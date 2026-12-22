import mongoose from 'mongoose';
import { AnalyticsEvent, Announcement, Subscriber } from '../models/index.js';
const TZ = 'Africa/Casablanca';
const OFFSET_MS = 60 * 60 * 1000;
function casablancaYmd(date) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const get = (t) => Number(parts.find((p) => p.type === t)?.value || '0');
    return { y: get('year'), m: get('month'), d: get('day') };
}
function midnightUtc(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - OFFSET_MS);
}
function ymdKeyFromDate(date) {
    const { y, m, d } = casablancaYmd(date);
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function addDays(date, days) { return new Date(date.getTime() + days * 86400000); }
export function resolveRange(query) {
    const preset = String(query.preset || '30d');
    const now = new Date();
    const { y, m, d } = casablancaYmd(now);
    const todayStart = midnightUtc(y, m, d);
    const tomorrowStart = addDays(todayStart, 1);
    let from;
    let to = tomorrowStart;
    let label = '30 jours';
    if (preset === 'today') {
        from = todayStart;
        label = "Aujourd'hui";
    }
    else if (preset === '7d') {
        from = addDays(todayStart, -6);
        label = '7 jours';
    }
    else if (preset === '30d') {
        from = addDays(todayStart, -29);
        label = '30 jours';
    }
    else if (preset === '12m') {
        from = midnightUtc(y, m - 11, 1);
        label = '12 mois';
    }
    else {
        const fromStr = typeof query.from === 'string' ? query.from : '';
        const toStr = typeof query.to === 'string' ? query.to : '';
        const pf = fromStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const pt = toStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (pf && pt) {
            from = midnightUtc(Number(pf[1]), Number(pf[2]), Number(pf[3]));
            to = addDays(midnightUtc(Number(pt[1]), Number(pt[2]), Number(pt[3])), 1);
            label = 'Personnalisé';
        }
        else {
            from = addDays(todayStart, -29);
        }
    }
    const durationMs = Math.max(86400000, to.getTime() - from.getTime());
    const prevFrom = new Date(from.getTime() - durationMs);
    const prevTo = from;
    return { preset, from, to, prevFrom, prevTo, tz: TZ, label };
}
function pctDelta(current, previous) {
    if (previous === 0)
        return current === 0 ? 0 : null;
    return Number((((current - previous) / previous) * 100).toFixed(1));
}
async function countEvents(match) { return AnalyticsEvent.countDocuments(match); }
async function countUnique(match) {
    const r = await AnalyticsEvent.aggregate([{ $match: match }, { $group: { _id: '$sessionHash' } }, { $count: 'n' }]);
    return r[0]?.n || 0;
}
const VIEW_TYPES = ['page_view', 'announcement_view', 'article_view'];
export async function getOverview(query) {
    const range = resolveRange(query);
    const base = { ts: { $gte: range.from, $lt: range.to }, isBot: false, isAdmin: false };
    const prev = { ts: { $gte: range.prevFrom, $lt: range.prevTo }, isBot: false, isAdmin: false };
    const viewBase = { ...base, type: { $in: VIEW_TYPES } };
    const viewPrev = { ...prev, type: { $in: VIEW_TYPES } };
    const now = new Date();
    const in7 = new Date(now.getTime() + 7 * 86400000);
    const { y, m, d } = casablancaYmd(now);
    const todayMid = midnightUtc(y, m, d);
    const dowShort = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date(todayMid.getTime() + OFFSET_MS));
    const dowMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    const mondayThis = addDays(todayMid, -(dowMap[dowShort] ?? 0));
    const mondayLast = addDays(mondayThis, -7);
    const mondayNext = addDays(mondayThis, 7);
    const [dataAvailableSinceDoc, views, prevViews, uniqueVisitors, prevUniqueVisitors, applyClicks, prevApplyClicks, newSubscribers, prevNewSubscribers, viewsByDay, viewsByWeek, viewsByMonth, viewsByWeekday, topAnnouncements, topCategories, topOrgs, topReferrers, expiringSoon, drafts, noViews, thisWeekByDay, lastWeekByDay,] = await Promise.all([
        AnalyticsEvent.findOne({ isBot: false, isAdmin: false }).sort({ ts: 1 }).select('ts').lean(),
        countEvents(viewBase), countEvents(viewPrev),
        countUnique(base), countUnique(prev),
        countEvents({ ...base, type: 'apply_click' }), countEvents({ ...prev, type: 'apply_click' }),
        Subscriber.countDocuments({ createdAt: { $gte: range.from, $lt: range.to } }),
        Subscriber.countDocuments({ createdAt: { $gte: range.prevFrom, $lt: range.prevTo } }),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%G-W%V', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $isoDayOfWeek: { date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([
            { $match: { ...base, type: 'announcement_view', itemId: { $ne: '' } } },
            { $group: { _id: '$itemId', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 5 },
            { $lookup: { from: 'announcements', let: { id: '$_id' }, pipeline: [
                        { $addFields: { idStr: { $toString: '$_id' } } },
                        { $match: { $expr: { $eq: ['$idStr', '$$id'] } } },
                        { $project: { title: 1, slug: 1, type: 1, status: 1 } },
                    ], as: 'ann' } },
            { $unwind: { path: '$ann', preserveNullAndEmptyArrays: true } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...base, type: 'announcement_view', itemId: { $ne: '' } } },
            { $group: { _id: '$itemId', views: { $sum: 1 } } },
            { $lookup: { from: 'announcements', let: { id: '$_id' }, pipeline: [
                        { $addFields: { idStr: { $toString: '$_id' } } },
                        { $match: { $expr: { $eq: ['$idStr', '$$id'] } } },
                        { $project: { sector: 1 } },
                    ], as: 'ann' } },
            { $unwind: '$ann' },
            { $group: { _id: '$ann.sector', views: { $sum: '$views' } } },
            { $sort: { views: -1 } }, { $limit: 5 },
            { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'cat' } },
            { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...base, type: 'announcement_view', itemId: { $ne: '' } } },
            { $group: { _id: '$itemId', views: { $sum: 1 } } },
            { $lookup: { from: 'announcements', let: { id: '$_id' }, pipeline: [
                        { $addFields: { idStr: { $toString: '$_id' } } },
                        { $match: { $expr: { $eq: ['$idStr', '$$id'] } } },
                        { $project: { organization: 1 } },
                    ], as: 'ann' } },
            { $unwind: '$ann' },
            { $group: { _id: '$ann.organization', views: { $sum: '$views' } } },
            { $sort: { views: -1 } }, { $limit: 5 },
            { $lookup: { from: 'organizations', localField: '_id', foreignField: '_id', as: 'org' } },
            { $unwind: { path: '$org', preserveNullAndEmptyArrays: true } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...base, referrerHost: { $nin: ['', null] } } },
            { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 10 },
        ]),
        Announcement.find({ status: 'published', deadlineDate: { $gte: now, $lte: in7 } }).select('title slug deadlineDate status').sort({ deadlineDate: 1 }).limit(10).lean(),
        Announcement.find({ status: 'draft' }).select('title slug updatedAt status').sort({ updatedAt: -1 }).limit(10).lean(),
        Announcement.find({ status: 'published', views: 0 }).select('title slug createdAt status views').sort({ createdAt: -1 }).limit(10).lean(),
        AnalyticsEvent.aggregate([
            { $match: { ts: { $gte: mondayThis, $lt: mondayNext }, isBot: false, isAdmin: false, type: { $in: VIEW_TYPES } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ts: { $gte: mondayLast, $lt: mondayThis }, isBot: false, isAdmin: false, type: { $in: VIEW_TYPES } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
    ]);
    const weekDayLabels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    function buildWeekSeries(monday, rows) {
        const map = new Map(rows.map((r) => [r._id, r.views]));
        return weekDayLabels.map((label, i) => {
            const dt = addDays(monday, i);
            const key = ymdKeyFromDate(new Date(dt.getTime() + OFFSET_MS));
            return { day: label, date: key, views: map.get(key) || 0 };
        });
    }
    const thisWeekSeries = buildWeekSeries(mondayThis, thisWeekByDay);
    const lastWeekSeries = buildWeekSeries(mondayLast, lastWeekByDay);
    const thisWeekTotal = thisWeekSeries.reduce((s, r) => s + r.views, 0);
    const bestDay = thisWeekSeries.reduce((a, b) => (b.views > a.views ? b : a), thisWeekSeries[0]);
    const worstDay = thisWeekSeries.reduce((a, b) => (b.views < a.views ? b : a), thisWeekSeries[0]);
    const weekdayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const weekdayMap = new Map(viewsByWeekday.map((r) => [r._id, r.views]));
    const weekdaySeries = weekdayNames.map((name, i) => ({ day: name, views: weekdayMap.get(i + 1) || 0 }));
    return {
        range: { preset: range.preset, from: range.from, to: range.to, prevFrom: range.prevFrom, prevTo: range.prevTo, tz: range.tz, label: range.label },
        dataAvailableSince: dataAvailableSinceDoc?.ts || null,
        kpis: {
            views: { value: views, prev: prevViews, delta: pctDelta(views, prevViews) },
            uniqueVisitors: { value: uniqueVisitors, prev: prevUniqueVisitors, delta: pctDelta(uniqueVisitors, prevUniqueVisitors) },
            applyClicks: { value: applyClicks, prev: prevApplyClicks, delta: pctDelta(applyClicks, prevApplyClicks) },
            newSubscribers: { value: newSubscribers, prev: prevNewSubscribers, delta: pctDelta(newSubscribers, prevNewSubscribers) },
        },
        series: {
            byDay: viewsByDay.map((r) => ({ date: r._id, views: r.views })),
            byWeek: viewsByWeek.map((r) => ({ week: r._id, views: r.views })),
            byMonth: viewsByMonth.map((r) => ({ month: r._id, views: r.views })),
            byWeekday: weekdaySeries,
            thisWeek: thisWeekSeries,
            lastWeek: lastWeekSeries,
        },
        weekCompare: { bestDay, worstDay, average: Number((thisWeekTotal / 7).toFixed(1)), thisWeekTotal, lastWeekTotal: lastWeekSeries.reduce((s, r) => s + r.views, 0) },
        top: {
            annonces: topAnnouncements.map((r) => ({ _id: r._id, views: r.views, title: r.ann?.title || { fr: '(Annonce supprimée)', ar: '' }, slug: r.ann?.slug || '', type: r.ann?.type || '' })),
            categories: topCategories.map((r) => ({ _id: String(r._id), name: r.cat?.name || { fr: '—', ar: '—' }, views: r.views })),
            organismes: topOrgs.map((r) => ({ _id: String(r._id), name: r.org?.name || { fr: '—', ar: '—' }, views: r.views })),
            referrers: topReferrers.map((r) => ({ host: r._id, views: r.views })),
        },
        todo: {
            expiringSoon: expiringSoon.map((a) => ({ _id: String(a._id), title: a.title, slug: a.slug, deadlineDate: a.deadlineDate })),
            drafts: drafts.map((a) => ({ _id: String(a._id), title: a.title, slug: a.slug, updatedAt: a.updatedAt })),
            noViews: noViews.map((a) => ({ _id: String(a._id), title: a.title, slug: a.slug, createdAt: a.createdAt })),
        },
    };
}
export async function getDayDetail(dateStr) {
    const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m)
        return { date: dateStr, topAnnouncements: [], referrers: [] };
    const from = midnightUtc(Number(m[1]), Number(m[2]), Number(m[3]));
    const to = addDays(from, 1);
    const match = { ts: { $gte: from, $lt: to }, isBot: false, isAdmin: false };
    const [topAnnouncements, referrers] = await Promise.all([
        AnalyticsEvent.aggregate([
            { $match: { ...match, type: 'announcement_view', itemId: { $ne: '' } } },
            { $group: { _id: '$itemId', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 10 },
            { $lookup: { from: 'announcements', let: { id: '$_id' }, pipeline: [
                        { $addFields: { idStr: { $toString: '$_id' } } },
                        { $match: { $expr: { $eq: ['$idStr', '$$id'] } } },
                        { $project: { title: 1, slug: 1 } },
                    ], as: 'ann' } },
            { $unwind: { path: '$ann', preserveNullAndEmptyArrays: true } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...match, referrerHost: { $nin: ['', null] } } },
            { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 10 },
        ]),
    ]);
    return {
        date: dateStr,
        topAnnouncements: topAnnouncements.map((r) => ({ _id: r._id, views: r.views, title: r.ann?.title || { fr: '(Annonce supprimée)', ar: '' }, slug: r.ann?.slug || '' })),
        referrers: referrers.map((r) => ({ host: r._id, views: r.views })),
    };
}
export async function getAnnouncementOverview(id, query) {
    if (!mongoose.Types.ObjectId.isValid(id))
        return null;
    const ann = await Announcement.findById(id)
        .select('title slug type status deadlineDate publicationDate views')
        .lean();
    if (!ann)
        return null;
    const range = resolveRange(query);
    const itemFilter = { itemId: String(ann._id) };
    const base = { ...itemFilter, ts: { $gte: range.from, $lt: range.to }, isBot: false, isAdmin: false };
    const prev = { ...itemFilter, ts: { $gte: range.prevFrom, $lt: range.prevTo }, isBot: false, isAdmin: false };
    const viewBase = { ...base, type: 'announcement_view' };
    const viewPrev = { ...prev, type: 'announcement_view' };
    const clickBase = { ...base, type: 'apply_click' };
    const clickPrev = { ...prev, type: 'apply_click' };
    const now = new Date();
    const { y, m, d } = casablancaYmd(now);
    const todayMid = midnightUtc(y, m, d);
    const dowShort = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date(todayMid.getTime() + OFFSET_MS));
    const dowMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    const mondayThis = addDays(todayMid, -(dowMap[dowShort] ?? 0));
    const mondayLast = addDays(mondayThis, -7);
    const mondayNext = addDays(mondayThis, 7);
    const [dataAvailableSinceDoc, views, prevViews, uniqueVisitors, prevUniqueVisitors, applyClicks, prevApplyClicks, viewsByDay, viewsByWeek, viewsByMonth, viewsByWeekday, referrers, devices, thisWeekByDay, lastWeekByDay,] = await Promise.all([
        AnalyticsEvent.findOne({ ...itemFilter, isBot: false, isAdmin: false }).sort({ ts: 1 }).select('ts').lean(),
        countEvents(viewBase), countEvents(viewPrev),
        countUnique(viewBase), countUnique(viewPrev),
        countEvents(clickBase), countEvents(clickPrev),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%G-W%V', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([{ $match: viewBase }, { $group: { _id: { $isoDayOfWeek: { date: '$ts', timezone: TZ } }, views: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        AnalyticsEvent.aggregate([
            { $match: { ...base, referrerHost: { $nin: ['', null] } } },
            { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 10 },
        ]),
        AnalyticsEvent.aggregate([
            { $match: base },
            { $group: { _id: '$device', views: { $sum: 1 } } },
            { $sort: { views: -1 } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...itemFilter, type: 'announcement_view', isBot: false, isAdmin: false, ts: { $gte: mondayThis, $lt: mondayNext } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
        AnalyticsEvent.aggregate([
            { $match: { ...itemFilter, type: 'announcement_view', isBot: false, isAdmin: false, ts: { $gte: mondayLast, $lt: mondayThis } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: TZ } }, views: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
    ]);
    const weekDayLabels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    function buildWeekSeries(monday, rows) {
        const map = new Map(rows.map((r) => [r._id, r.views]));
        return weekDayLabels.map((label, i) => {
            const key = ymdKeyFromDate(new Date(addDays(monday, i).getTime() + OFFSET_MS));
            return { day: label, date: key, views: map.get(key) || 0 };
        });
    }
    const thisWeekSeries = buildWeekSeries(mondayThis, thisWeekByDay);
    const lastWeekSeries = buildWeekSeries(mondayLast, lastWeekByDay);
    const thisWeekTotal = thisWeekSeries.reduce((s, r) => s + r.views, 0);
    const bestDay = thisWeekSeries.reduce((a, b) => (b.views > a.views ? b : a), thisWeekSeries[0]);
    const worstDay = thisWeekSeries.reduce((a, b) => (b.views < a.views ? b : a), thisWeekSeries[0]);
    const weekdayMap = new Map(viewsByWeekday.map((r) => [r._id, r.views]));
    const weekdaySeries = weekDayLabels.map((name, i) => ({ day: name, views: weekdayMap.get(i + 1) || 0 }));
    const ctr = views > 0 ? Number(((applyClicks / views) * 100).toFixed(2)) : null;
    const prevCtr = prevViews > 0 ? Number(((prevApplyClicks / prevViews) * 100).toFixed(2)) : null;
    const ctrDelta = ctr !== null && prevCtr !== null ? Number((ctr - prevCtr).toFixed(2)) : null;
    return {
        announcement: {
            _id: String(ann._id),
            title: ann.title,
            slug: ann.slug,
            type: ann.type,
            status: ann.status,
            deadlineDate: ann.deadlineDate,
            publicationDate: ann.publicationDate,
            historicViewsCounter: ann.views,
        },
        range: { preset: range.preset, from: range.from, to: range.to, prevFrom: range.prevFrom, prevTo: range.prevTo, tz: range.tz, label: range.label },
        dataAvailableSince: dataAvailableSinceDoc?.ts || null,
        kpis: {
            views: { value: views, prev: prevViews, delta: pctDelta(views, prevViews) },
            uniqueVisitors: { value: uniqueVisitors, prev: prevUniqueVisitors, delta: pctDelta(uniqueVisitors, prevUniqueVisitors) },
            applyClicks: { value: applyClicks, prev: prevApplyClicks, delta: pctDelta(applyClicks, prevApplyClicks) },
            ctr: { value: ctr, prev: prevCtr, delta: ctrDelta },
        },
        series: {
            byDay: viewsByDay.map((r) => ({ date: r._id, views: r.views })),
            byWeek: viewsByWeek.map((r) => ({ week: r._id, views: r.views })),
            byMonth: viewsByMonth.map((r) => ({ month: r._id, views: r.views })),
            byWeekday: weekdaySeries,
            thisWeek: thisWeekSeries,
            lastWeek: lastWeekSeries,
        },
        weekCompare: { bestDay, worstDay, average: Number((thisWeekTotal / 7).toFixed(1)), thisWeekTotal, lastWeekTotal: lastWeekSeries.reduce((s, r) => s + r.views, 0) },
        top: {
            referrers: referrers.map((r) => ({ host: r._id, views: r.views })),
            devices: devices.map((r) => ({ device: r._id, views: r.views })),
        },
    };
}
export async function getAnnouncementDayDetail(id, dateStr) {
    const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m)
        return { date: dateStr, referrers: [], devices: [] };
    const from = midnightUtc(Number(m[1]), Number(m[2]), Number(m[3]));
    const to = addDays(from, 1);
    const match = { itemId: id, ts: { $gte: from, $lt: to }, isBot: false, isAdmin: false, type: 'announcement_view' };
    const [referrers, devices] = await Promise.all([
        AnalyticsEvent.aggregate([
            { $match: { ...match, referrerHost: { $nin: ['', null] } } },
            { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
            { $sort: { views: -1 } }, { $limit: 10 },
        ]),
        AnalyticsEvent.aggregate([
            { $match: match },
            { $group: { _id: '$device', views: { $sum: 1 } } },
            { $sort: { views: -1 } },
        ]),
    ]);
    return {
        date: dateStr,
        views: referrers.length === 0 && devices.length === 0 ? 0 : devices.reduce((s, r) => s + r.views, 0),
        referrers: referrers.map((r) => ({ host: r._id, views: r.views })),
        devices: devices.map((r) => ({ device: r._id, views: r.views })),
    };
}
