import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Announcement, Organization, Category, CityRegion, Article, Ad, AdEvent, Subscriber, AdminUser, } from '../models/index.js';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { validateBody, slugify, AppError } from '../middleware/errorHandler.js';
import { uploadMiddleware, csvUploadMiddleware, processAndSaveUpload } from '../middleware/upload.js';
import { announcementInputSchema, bulkActionSchema, organizationInputSchema, categoryInputSchema, articleInputSchema, campaignInputSchema, campaignStatusSchema, } from '../validators/schemas.js';
import { ANNOUNCEMENT_CSV_COLUMNS, announcementToCsvRow, parseCsv, toCsv } from '../services/csv.service.js';
import { computeStatus, getAdUnitId, sanitizeCustomHtml, syncCampaignStatuses } from '../services/campaign.service.js';
import { fetchOfficialAdSenseStats, getConfiguredPublisherId, normalizePublisherId } from '../services/adsense.service.js';
import { DIPLOMA_LEVELS, normalizeAnnouncementRefs, normalizeSelectItem } from '../utils/normalize.js';
import { getOverview, getDayDetail, getAnnouncementOverview, getAnnouncementDayDetail } from '../services/dashboard.service.js';
import { z } from 'zod';
import { requireObjectIdParam, sensitiveAdminRateLimit, auditAdmin, adminMutationOriginCheck } from '../middleware/adminSecurity.js';
import { validateQuery } from '../middleware/errorHandler.js';
const router = Router();
const adminWriteLimiter = sensitiveAdminRateLimit(120);
const adminSensitiveLimiter = sensitiveAdminRateLimit(30);
const adminUploadLimiter = sensitiveAdminRateLimit(60);
const dashboardQuerySchema = z.object({
    preset: z.enum(['today', '7d', '30d', '12m', 'custom']).optional(),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
const dayDetailQuerySchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
const listAnnouncementsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).max(10000).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    status: z.enum(['draft', 'published', 'expired']).optional(),
    type: z.enum(['job', 'concours', 'internship', 'result', 'guide']).optional(),
    q: z.string().trim().max(120).optional(),
});
const listQuerySchema = z.object({
    page: z.coerce.number().int().min(1).max(10000).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    q: z.string().trim().max(120).optional(),
});
router.use(requireAuth);
router.use(requirePasswordChanged);
router.use(adminMutationOriginCheck);
async function uniqueSlug(model, base, excludeId) {
    const clean = slugify(base) || `item-${Date.now()}`;
    let candidate = clean;
    let suffix = 1;
    while (true) {
        const query = { slug: candidate };
        if (excludeId)
            query._id = { $ne: excludeId };
        const exists = await model.exists(query);
        if (!exists)
            return candidate;
        candidate = `${clean}-${suffix++}`;
    }
}
router.get('/dashboard/overview', validateQuery(dashboardQuerySchema), async (req, res, next) => {
    try {
        const data = await getOverview(req.query);
        res.json(data);
    }
    catch (err) {
        next(err);
    }
});
router.get('/dashboard/day-detail', validateQuery(dayDetailQuerySchema), async (req, res, next) => {
    try {
        const date = String(req.query.date || '');
        const data = await getDayDetail(date);
        res.json(data);
    }
    catch (err) {
        next(err);
    }
});
router.get('/dashboard/announcement/:id/overview', requireObjectIdParam('id'), validateQuery(dashboardQuerySchema), async (req, res, next) => {
    try {
        const id = String(req.params.id);
        const data = await getAnnouncementOverview(id, req.query);
        if (!data)
            throw new AppError('Annonce introuvable', 404);
        res.json(data);
    }
    catch (err) {
        next(err);
    }
});
router.get('/dashboard/announcement/:id/day-detail', requireObjectIdParam('id'), validateQuery(dayDetailQuerySchema), async (req, res, next) => {
    try {
        const id = String(req.params.id);
        const data = await getAnnouncementDayDetail(id, String(req.query.date || ''));
        res.json(data);
    }
    catch (err) {
        next(err);
    }
});
// Dashboard Stats — advertising figures come from real AdEvent records only.
router.get('/stats', async (_req, res, next) => {
    try {
        await syncCampaignStatuses();
        const [totalAnnouncements, publishedCount, expiredCount, draftCount, viewsAgg, eventCounts, statusCounts, typeCounts, subscriberCount, articleCount, topAnnouncements, topAds,] = await Promise.all([
            Announcement.countDocuments(),
            Announcement.countDocuments({ status: 'published' }),
            Announcement.countDocuments({ status: 'expired' }),
            Announcement.countDocuments({ status: 'draft' }),
            Announcement.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
            AdEvent.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
            Ad.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Ad.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
            Subscriber.countDocuments({ active: true }),
            Article.countDocuments(),
            Announcement.find().select('title slug type views status createdAt').sort({ views: -1 }).limit(5).lean(),
            AdEvent.aggregate([
                {
                    $group: {
                        _id: { campaignId: '$campaignId', type: '$type' },
                        count: { $sum: 1 },
                    },
                },
                {
                    $group: {
                        _id: '$_id.campaignId',
                        impressions: {
                            $sum: { $cond: [{ $eq: ['$_id.type', 'impression'] }, '$count', 0] },
                        },
                        clicks: { $sum: { $cond: [{ $eq: ['$_id.type', 'click'] }, '$count', 0] } },
                    },
                },
                { $lookup: { from: 'ads', localField: '_id', foreignField: '_id', as: 'ad' } },
                { $unwind: '$ad' },
                { $match: { 'ad.type': { $in: ['direct', 'adsterra'] } } },
                {
                    $project: {
                        title: '$ad.title',
                        slotId: '$ad.slotId',
                        status: '$ad.status',
                        type: '$ad.type',
                        impressions: 1,
                        clicks: 1,
                    },
                },
                { $sort: { clicks: -1 } },
                { $limit: 5 },
            ]),
        ]);
        const countFor = (rows, key) => rows.find((row) => row._id === key)?.count ?? 0;
        const totalAdImpressions = countFor(eventCounts, 'impression');
        const totalAdClicks = countFor(eventCounts, 'click');
        res.json({
            totalAnnouncements,
            publishedCount,
            expiredCount,
            draftCount,
            totalViews: viewsAgg[0]?.totalViews ?? 0,
            totalAdImpressions,
            totalAdClicks,
            activeCampaigns: countFor(statusCounts, 'active'),
            pausedCampaigns: countFor(statusCounts, 'paused'),
            expiredCampaigns: countFor(statusCounts, 'expired'),
            scheduledCampaigns: countFor(statusCounts, 'scheduled'),
            archivedCampaigns: countFor(statusCounts, 'archived'),
            directCampaigns: countFor(typeCounts, 'direct'),
            adsenseCampaigns: countFor(typeCounts, 'adsense'),
            adsenseConfigured: Boolean(getConfiguredPublisherId()),
            subscriberCount,
            articleCount,
            topAnnouncements,
            topAds: topAds.map((ad) => ({
                _id: String(ad._id),
                title: ad.title,
                slotId: ad.slotId,
                status: ad.status,
                impressions: ad.impressions,
                clicks: ad.clicks,
            })),
        });
    }
    catch (err) {
        next(err);
    }
});
// File upload (PDF / images -> WebP)
router.post('/upload', adminUploadLimiter, auditAdmin('upload', 'file'), uploadMiddleware.array('files', 5), async (req, res, next) => {
    try {
        const files = req.files;
        if (!files || files.length === 0) {
            throw new AppError('No files uploaded', 400);
        }
        const saved = await Promise.all(files.map(processAndSaveUpload));
        res.status(201).json({ files: saved });
    }
    catch (err) {
        next(err);
    }
});
// Announcements CRUD
router.get('/announcements', validateQuery(listAnnouncementsQuerySchema), async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
        const status = req.query.status;
        const type = req.query.type;
        const q = req.query.q;
        const filter = {};
        if (status)
            filter.status = status;
        if (type)
            filter.type = type;
        if (q) {
            const r = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ 'title.fr': r }, { 'title.ar': r }];
        }
        const [items, total] = await Promise.all([
            Announcement.find(filter)
                .populate('organization', 'name slug')
                .populate('cityRegion', 'cityName slug')
                .populate('sector', 'name slug')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Announcement.countDocuments(filter),
        ]);
        res.json({ items: items.map(normalizeAnnouncementRefs), total, page, totalPages: Math.ceil(total / limit) });
    }
    catch (err) {
        next(err);
    }
});
// Export announcements as CSV (admin + editor)
router.get('/announcements/export', adminSensitiveLimiter, auditAdmin('export', 'announcement'), async (req, res, next) => {
    try {
        const status = req.query.status;
        const type = req.query.type;
        const q = req.query.q;
        const filter = {};
        if (status)
            filter.status = status;
        if (type)
            filter.type = type;
        if (q) {
            const r = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ 'title.fr': r }, { 'title.ar': r }];
        }
        const items = await Announcement.find(filter)
            .populate('organization', 'name slug')
            .populate('cityRegion', 'cityName slug')
            .populate('sector', 'name slug')
            .sort({ createdAt: -1 })
            .lean();
        const rows = items.map((doc) => announcementToCsvRow(normalizeAnnouncementRefs(doc)));
        const csv = toCsv(rows, ANNOUNCEMENT_CSV_COLUMNS);
        const filename = `postily-announcements-${new Date().toISOString().slice(0, 10)}.csv`;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    }
    catch (err) {
        next(err);
    }
});
function normalizeName(value) {
    return value.trim().toLowerCase();
}
async function resolveOrganizationRef(name, slugHint) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (!cleanName && !cleanSlug)
        return null;
    if (cleanSlug) {
        const bySlug = await Organization.findOne({ slug: cleanSlug });
        if (bySlug)
            return bySlug._id;
    }
    if (cleanName) {
        const all = await Organization.find().select('name slug').lean();
        const low = normalizeName(cleanName);
        const match = all.find((o) => {
            const fr = normalizeName(o.name?.fr || '');
            const ar = normalizeName(o.name?.ar || '');
            return fr === low || ar === low || (low.length > 4 && (fr.includes(low) || low.includes(fr)));
        });
        if (match)
            return match._id;
        // Auto-create organization (same spirit as scraper)
        const slug = await uniqueSlug(Organization, cleanSlug || cleanName);
        const created = await Organization.create({
            name: { fr: cleanName, ar: cleanName },
            slug,
            type: 'public_office',
            logo: '',
            website: '',
            description: { fr: '', ar: '' },
            city: '',
            featured: false,
        });
        return created._id;
    }
    return null;
}
async function resolveCityRegionRef(name, slugHint) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (cleanSlug) {
        const bySlug = await CityRegion.findOne({ slug: cleanSlug }).select('_id').lean();
        if (bySlug)
            return bySlug._id;
    }
    if (cleanName) {
        const low = normalizeName(cleanName);
        const all = await CityRegion.find().select('cityName regionName slug').lean();
        const match = all.find((r) => {
            const cityFr = normalizeName(r.cityName?.fr || '');
            const regionFr = normalizeName(r.regionName?.fr || '');
            const cityAr = String(r.cityName?.ar || '').trim();
            return cityFr === low || regionFr === low || (cityAr && cleanName.includes(cityAr)) || (cityFr && low.includes(cityFr));
        });
        if (match)
            return match._id;
    }
    // Fallback: Rabat then first
    const rabat = await CityRegion.findOne({ slug: 'rabat' }).select('_id').lean();
    if (rabat)
        return rabat._id;
    const first = await CityRegion.findOne().select('_id').lean();
    return first?._id ?? null;
}
async function resolveCategoryRef(name, slugHint) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (cleanSlug) {
        const bySlug = await Category.findOne({ slug: cleanSlug }).select('_id').lean();
        if (bySlug)
            return bySlug._id;
    }
    if (cleanName) {
        const low = normalizeName(cleanName);
        const all = await Category.find().select('name slug').lean();
        const match = all.find((c) => {
            const fr = normalizeName(c.name?.fr || '');
            const ar = normalizeName(c.name?.ar || '');
            return fr === low || ar === low || (fr && low.includes(fr)) || (fr && fr.includes(low));
        });
        if (match)
            return match._id;
    }
    const first = await Category.findOne().sort({ order: 1 }).select('_id').lean();
    return first?._id ?? null;
}
function parseBool(value) {
    return ['1', 'true', 'yes', 'oui', 'vrai'].includes(value.trim().toLowerCase());
}
function parseDateValue(value) {
    const v = (value || '').trim();
    if (!v)
        return undefined;
    const d = new Date(v);
    if (Number.isNaN(d.getTime()))
        return undefined;
    return d;
}
// Import announcements from CSV (admin + editor)
router.post('/announcements/import', requireRole('admin'), adminSensitiveLimiter, auditAdmin('import', 'announcement'), csvUploadMiddleware.single('file'), async (req, res, next) => {
    try {
        const file = req.file;
        if (!file)
            throw new AppError('CSV file is required (field name: file)', 400);
        const content = file.buffer.toString('utf8');
        const rows = parseCsv(content);
        if (rows.length === 0) {
            throw new AppError('CSV file is empty or has no data rows', 400);
        }
        const summary = {
            total: rows.length,
            inserted: 0,
            updated: 0,
            skipped: 0,
            errors: [],
        };
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNum = i + 2; // header is row 1
            try {
                const titleFr = (row.title_fr || row.title || '').trim();
                const titleAr = (row.title_ar || titleFr).trim();
                if (!titleFr) {
                    summary.skipped++;
                    summary.errors.push({ row: rowNum, message: 'Missing title_fr' });
                    continue;
                }
                const orgId = await resolveOrganizationRef(row.organization || '', row.organization_slug || '');
                if (!orgId) {
                    summary.skipped++;
                    summary.errors.push({ row: rowNum, message: 'Organization could not be resolved' });
                    continue;
                }
                const cityId = await resolveCityRegionRef(row.cityRegion || '', row.cityRegion_slug || '');
                if (!cityId) {
                    summary.skipped++;
                    summary.errors.push({ row: rowNum, message: 'City/region could not be resolved (seed cityregions first)' });
                    continue;
                }
                const sectorId = await resolveCategoryRef(row.sector || '', row.sector_slug || '');
                if (!sectorId) {
                    summary.skipped++;
                    summary.errors.push({ row: rowNum, message: 'Sector/category could not be resolved (seed categories first)' });
                    continue;
                }
                const type = (row.type || 'concours').trim();
                const diplomaLevel = (row.diplomaLevel || 'bac3').trim();
                const contractType = (row.contractType || 'fonction_publique').trim();
                const status = (row.status || 'draft').trim();
                const tags = (row.tags || '')
                    .split(/[|;,]/)
                    .map((t) => t.trim())
                    .filter(Boolean);
                const payload = {
                    title: { fr: titleFr, ar: titleAr },
                    type: ['job', 'concours', 'internship', 'result', 'guide'].includes(type) ? type : 'concours',
                    organization: orgId,
                    cityRegion: cityId,
                    sector: sectorId,
                    diplomaLevel: ['none', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat'].includes(diplomaLevel) ? diplomaLevel : 'bac3',
                    contractType: ['cdi', 'cdd', 'anapec', 'stage', 'freelance', 'fonction_publique', 'other'].includes(contractType)
                        ? contractType
                        : 'fonction_publique',
                    numberOfPositions: Math.max(0, parseInt(row.numberOfPositions || '1', 10) || 1),
                    publicationDate: parseDateValue(row.publicationDate) || new Date(),
                    deadlineDate: parseDateValue(row.deadlineDate),
                    examDate: parseDateValue(row.examDate),
                    description: { fr: (row.description_fr || '').trim(), ar: (row.description_ar || row.description_fr || '').trim() },
                    requirements: { fr: (row.requirements_fr || '').trim(), ar: (row.requirements_ar || '').trim() },
                    howToApply: { fr: (row.howToApply_fr || '').trim(), ar: (row.howToApply_ar || '').trim() },
                    officialLink: (row.officialLink || '').trim(),
                    source: (row.source || 'csv-import').trim(),
                    status: ['draft', 'published', 'expired'].includes(status) ? status : 'draft',
                    featured: parseBool(row.featured || ''),
                    tags,
                };
                // Ensure required bilingual description is not empty
                if (!payload.description.fr) {
                    payload.description.fr = titleFr;
                    payload.description.ar = payload.description.ar || titleAr;
                }
                if (!payload.description.ar) {
                    payload.description.ar = payload.description.fr;
                }
                const existingId = (row.id || '').trim();
                if (existingId && /^[a-fA-F0-9]{24}$/.test(existingId)) {
                    const updated = await Announcement.findByIdAndUpdate(existingId, { $set: payload }, { new: true, runValidators: true });
                    if (updated) {
                        summary.updated++;
                        continue;
                    }
                    // fall through to create if id not found
                }
                // Dedup by officialLink or slug
                const officialLink = payload.officialLink || '';
                if (officialLink) {
                    const existing = await Announcement.findOne({ officialLink }).select('_id').lean();
                    if (existing) {
                        summary.skipped++;
                        continue;
                    }
                }
                const slug = (row.slug || '').trim() || await uniqueSlug(Announcement, titleFr);
                const existingSlug = await Announcement.findOne({ slug }).select('_id').lean();
                if (existingSlug) {
                    // update existing by slug
                    await Announcement.findByIdAndUpdate(existingSlug._id, { $set: payload }, { runValidators: true });
                    summary.updated++;
                    continue;
                }
                await Announcement.create({
                    ...payload,
                    slug,
                    createdBy: req.admin?.id,
                });
                summary.inserted++;
            }
            catch (rowErr) {
                summary.skipped++;
                summary.errors.push({ row: rowNum, message: rowErr?.message || 'Invalid row' });
            }
        }
        res.status(200).json({
            message: `Import terminé: ${summary.inserted} ajoutée(s), ${summary.updated} mise(s) à jour, ${summary.skipped} ignorée(s).`,
            ...summary,
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/announcements/:id', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const doc = await Announcement.findById(req.params.id).lean();
        if (!doc)
            throw new AppError('Announcement not found', 404);
        res.json({ announcement: doc });
    }
    catch (err) {
        next(err);
    }
});
router.post('/announcements', adminWriteLimiter, auditAdmin('create', 'announcement'), validateBody(announcementInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const slug = await uniqueSlug(Announcement, data.slug || data.title.fr);
        const created = await Announcement.create({
            ...data,
            slug,
            createdBy: req.admin?.id,
        });
        res.status(201).json({ announcement: created });
    }
    catch (err) {
        next(err);
    }
});
router.put('/announcements/:id', requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('update', 'announcement'), validateBody(announcementInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const id = String(req.params.id);
        const slug = data.slug
            ? await uniqueSlug(Announcement, data.slug, id)
            : undefined;
        const updated = await Announcement.findByIdAndUpdate(req.params.id, { ...data, ...(slug ? { slug } : {}) }, { new: true, runValidators: true });
        if (!updated)
            throw new AppError('Announcement not found', 404);
        res.json({ announcement: updated });
    }
    catch (err) {
        next(err);
    }
});
router.post('/announcements/:id/duplicate', requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('duplicate', 'announcement'), async (req, res, next) => {
    try {
        const source = await Announcement.findById(req.params.id).lean();
        if (!source)
            throw new AppError('Announcement not found', 404);
        const slug = await uniqueSlug(Announcement, `${source.slug}-copie`);
        const { _id, createdAt, updatedAt, views, ...rest } = source;
        const copy = await Announcement.create({
            ...rest,
            title: {
                fr: `${source.title.fr} (Copie)`,
                ar: `${source.title.ar} (نسخة)`,
            },
            slug,
            status: 'draft',
            views: 0,
            featured: false,
            createdBy: req.admin?.id,
        });
        res.status(201).json({ announcement: copy });
    }
    catch (err) {
        next(err);
    }
});
router.post('/announcements/bulk', adminWriteLimiter, auditAdmin('bulk', 'announcement'), validateBody(bulkActionSchema), async (req, res, next) => {
    try {
        const { ids, action } = req.body;
        let result;
        if (action === 'delete') {
            result = await Announcement.deleteMany({ _id: { $in: ids } });
        }
        else if (action === 'publish') {
            result = await Announcement.updateMany({ _id: { $in: ids } }, { $set: { status: 'published' } });
        }
        else if (action === 'expire') {
            result = await Announcement.updateMany({ _id: { $in: ids } }, { $set: { status: 'expired' } });
        }
        else if (action === 'feature') {
            result = await Announcement.updateMany({ _id: { $in: ids } }, { $set: { featured: true } });
        }
        else if (action === 'unfeature') {
            result = await Announcement.updateMany({ _id: { $in: ids } }, { $set: { featured: false } });
        }
        res.json({ message: `Bulk action "${action}" applied`, result });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/announcements/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('delete', 'announcement'), async (req, res, next) => {
    try {
        const deleted = await Announcement.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Announcement not found', 404);
        res.json({ message: 'Deleted' });
    }
    catch (err) {
        next(err);
    }
});
// Organizations CRUD
router.get('/organizations', async (_req, res, next) => {
    try {
        const items = await Organization.find().sort({ 'name.fr': 1 }).lean();
        res.json({ items: items.map(normalizeSelectItem) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/organizations', adminWriteLimiter, auditAdmin('create', 'organization'), validateBody(organizationInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const slug = await uniqueSlug(Organization, data.slug || data.name.fr);
        const created = await Organization.create({ ...data, slug });
        res.status(201).json({ organization: created });
    }
    catch (err) {
        next(err);
    }
});
router.put('/organizations/:id', requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('update', 'organization'), validateBody(organizationInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const id = String(req.params.id);
        const slug = data.slug ? await uniqueSlug(Organization, data.slug, id) : undefined;
        const updated = await Organization.findByIdAndUpdate(req.params.id, { ...data, ...(slug ? { slug } : {}) }, { new: true });
        if (!updated)
            throw new AppError('Organization not found', 404);
        res.json({ organization: updated });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/organizations/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('delete', 'organization'), async (req, res, next) => {
    try {
        const deleted = await Organization.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Organization not found', 404);
        res.json({ message: 'Deleted' });
    }
    catch (err) {
        next(err);
    }
});
// Categories CRUD
router.get('/categories', async (_req, res, next) => {
    try {
        const items = await Category.find().sort({ order: 1 }).lean();
        res.json({ items: items.map(normalizeSelectItem) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/categories', adminWriteLimiter, auditAdmin('create', 'category'), validateBody(categoryInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const slug = await uniqueSlug(Category, data.slug || data.name.fr);
        const created = await Category.create({ ...data, slug });
        res.status(201).json({ category: created });
    }
    catch (err) {
        next(err);
    }
});
router.put('/categories/:id', requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('update', 'category'), validateBody(categoryInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const id = String(req.params.id);
        const slug = data.slug ? await uniqueSlug(Category, data.slug, id) : undefined;
        const updated = await Category.findByIdAndUpdate(req.params.id, { ...data, ...(slug ? { slug } : {}) }, { new: true });
        if (!updated)
            throw new AppError('Category not found', 404);
        res.json({ category: updated });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/categories/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('delete', 'category'), async (req, res, next) => {
    try {
        const deleted = await Category.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Category not found', 404);
        res.json({ message: 'Deleted' });
    }
    catch (err) {
        next(err);
    }
});
router.get('/diploma-levels', async (_req, res, next) => {
    try {
        res.json({ items: DIPLOMA_LEVELS });
    }
    catch (err) {
        next(err);
    }
});
// Regions list for dropdowns
router.get('/regions', async (_req, res, next) => {
    try {
        const items = await CityRegion.find().sort({ order: 1 }).lean();
        res.json({ items: items.map(normalizeSelectItem) });
    }
    catch (err) {
        next(err);
    }
});
// Articles CRUD
router.get('/articles', async (_req, res, next) => {
    try {
        const items = await Article.find().populate('category', 'name slug').sort({ createdAt: -1 }).lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/articles', adminWriteLimiter, auditAdmin('create', 'article'), validateBody(articleInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const slug = await uniqueSlug(Article, data.slug || data.title.fr);
        const created = await Article.create({ ...data, slug });
        res.status(201).json({ article: created });
    }
    catch (err) {
        next(err);
    }
});
router.put('/articles/:id', requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('update', 'article'), validateBody(articleInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const id = String(req.params.id);
        const slug = data.slug ? await uniqueSlug(Article, data.slug, id) : undefined;
        const updated = await Article.findByIdAndUpdate(req.params.id, { ...data, ...(slug ? { slug } : {}) }, { new: true });
        if (!updated)
            throw new AppError('Article not found', 404);
        res.json({ article: updated });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/articles/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('delete', 'article'), async (req, res, next) => {
    try {
        const deleted = await Article.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Article not found', 404);
        res.json({ message: 'Deleted' });
    }
    catch (err) {
        next(err);
    }
});
// Campaign CRUD — every mutation is restricted to administrators.
function buildCampaignPayload(data) {
    const now = new Date();
    const isDirect = data.type === 'direct';
    const isAdSense = data.type === 'adsense';
    const isAdsterra = data.type === 'adsterra';
    let status;
    if (data.status === 'archived') {
        status = 'archived';
    }
    else {
        status = computeStatus({ status: data.status ?? 'scheduled', startDate: data.startDate, endDate: data.endDate }, now);
    }
    const unitId = isAdSense ? data.adsenseAdUnitId : '';
    return {
        slotId: data.slotId,
        type: data.type,
        title: data.name,
        websiteUrl: data.websiteUrl,
        imageUrl: isDirect ? data.imageUrl : '',
        htmlCode: isDirect ? sanitizeCustomHtml(data.htmlCode) : '',
        adsensePublisherId: isAdSense
            ? normalizePublisherId(data.adsensePublisherId) || getConfiguredPublisherId() || ''
            : '',
        adsenseAdUnitId: unitId,
        adsenseSlotId: unitId,
        adsterraCode: isAdsterra ? String(data.adsterraCode || '').trim() : '',
        targetUrl: isDirect ? data.targetUrl : '',
        startDate: data.startDate,
        endDate: data.endDate,
        priority: data.priority,
        status,
        advertiserName: data.advertiserName,
    };
}
function withComputedStatus(doc) {
    if (!doc)
        return doc;
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    obj.status = computeStatus(obj);
    obj.adsenseAdUnitId = getAdUnitId(obj);
    if (obj.type === 'adsense') {
        obj.htmlCode = '';
        obj.adsterraCode = '';
    }
    if (obj.type === 'adsterra') {
        obj.htmlCode = '';
        obj.imageUrl = '';
        obj.targetUrl = '';
    }
    return obj;
}
router.get('/ads/stats', async (_req, res, next) => {
    try {
        await syncCampaignStatuses();
        const [events, statuses, types] = await Promise.all([
            AdEvent.aggregate([
                { $lookup: { from: 'ads', localField: 'campaignId', foreignField: '_id', as: 'ad' } },
                { $unwind: '$ad' },
                { $match: { 'ad.type': { $in: ['direct', 'adsterra'] } } },
                { $group: { _id: '$type', count: { $sum: 1 } } },
            ]),
            Ad.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Ad.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
        ]);
        const count = (rows, key) => rows.find((r) => r._id === key)?.count ?? 0;
        const impressions = count(events, 'impression');
        const clicks = count(events, 'click');
        res.json({
            // Locally tracked (direct/adsterra) only — AdSense figures never come from local events.
            impressions,
            clicks,
            ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
            active: count(statuses, 'active'),
            paused: count(statuses, 'paused'),
            expired: count(statuses, 'expired'),
            scheduled: count(statuses, 'scheduled'),
            archived: count(statuses, 'archived'),
            direct: count(types, 'direct'),
            adsense: count(types, 'adsense'),
            adsterra: count(types, 'adsterra'),
            adsenseConfigured: Boolean(getConfiguredPublisherId()),
            adsensePublisherId: getConfiguredPublisherId(),
        });
    }
    catch (err) {
        next(err);
    }
});
// Official AdSense figures, only when server-side API access is configured.
router.get('/ads/adsense-stats', requireRole('admin'), adminSensitiveLimiter, async (_req, res, next) => {
    try {
        res.json(await fetchOfficialAdSenseStats());
    }
    catch (err) {
        next(err);
    }
});
router.get('/ads', async (_req, res, next) => {
    try {
        await syncCampaignStatuses();
        const [items, eventCounts] = await Promise.all([
            Ad.find().sort({ slotId: 1, priority: -1, createdAt: -1 }).lean(),
            AdEvent.aggregate([
                { $group: { _id: { campaignId: '$campaignId', type: '$type' }, count: { $sum: 1 } } },
                {
                    $group: {
                        _id: '$_id.campaignId',
                        impressions: {
                            $sum: { $cond: [{ $eq: ['$_id.type', 'impression'] }, '$count', 0] },
                        },
                        clicks: { $sum: { $cond: [{ $eq: ['$_id.type', 'click'] }, '$count', 0] } },
                    },
                },
            ]),
        ]);
        const counts = new Map(eventCounts.map((row) => [String(row._id), { impressions: row.impressions, clicks: row.clicks }]));
        res.json({
            items: items.map((item) => ({
                ...withComputedStatus(item),
                impressions: counts.get(String(item._id))?.impressions ?? 0,
                clicks: counts.get(String(item._id))?.clicks ?? 0,
            })),
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/ads/:id', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const doc = await Ad.findById(req.params.id).lean();
        if (!doc)
            throw new AppError('Campagne introuvable', 404);
        res.json({ ad: withComputedStatus(doc) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/ads', requireRole('admin'), adminWriteLimiter, auditAdmin('create', 'ad'), validateBody(campaignInputSchema), async (req, res, next) => {
    try {
        const created = await Ad.create({ ...buildCampaignPayload(req.body), createdBy: req.admin?.id });
        res.status(201).json({ ad: withComputedStatus(created) });
    }
    catch (err) {
        next(err);
    }
});
router.put('/ads/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('update', 'ad'), validateBody(campaignInputSchema), async (req, res, next) => {
    try {
        const updated = await Ad.findByIdAndUpdate(req.params.id, { $set: buildCampaignPayload(req.body) }, { new: true, runValidators: true });
        if (!updated)
            throw new AppError('Campagne introuvable', 404);
        res.json({ ad: withComputedStatus(updated) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/ads/:id/status', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('status', 'ad'), validateBody(campaignStatusSchema), async (req, res, next) => {
    try {
        const { action } = req.body;
        const doc = await Ad.findById(req.params.id);
        if (!doc)
            throw new AppError('Campagne introuvable', 404);
        const now = new Date();
        if (action === 'pause') {
            if (now > new Date(doc.endDate))
                throw new AppError('Une campagne expirée ne peut pas être mise en pause', 400);
            doc.status = 'paused';
        }
        else if (action === 'activate') {
            if (now > new Date(doc.endDate))
                throw new AppError('Une campagne expirée ne peut pas être activée', 400);
            doc.status = now < new Date(doc.startDate) ? 'scheduled' : 'active';
        }
        else {
            doc.status = 'archived';
        }
        await doc.save();
        res.json({ ad: withComputedStatus(doc) });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/ads/:id', requireRole('admin'), requireObjectIdParam('id'), adminWriteLimiter, auditAdmin('delete', 'ad'), async (req, res, next) => {
    try {
        const deleted = await Ad.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Campagne introuvable', 404);
        await AdEvent.deleteMany({ campaignId: deleted._id });
        console.info(`[Campaigns] Admin ${req.admin?.email} deleted campaign ${deleted._id} (${deleted.title})`);
        res.json({ message: 'Campagne supprimée' });
    }
    catch (err) {
        next(err);
    }
});
// Admin users management (admin role only)
router.get('/users', requireRole('admin'), async (_req, res, next) => {
    try {
        const users = await AdminUser.find().select('-passwordHash').sort({ createdAt: -1 }).lean();
        res.json({ users });
    }
    catch (err) {
        next(err);
    }
});
router.post('/users', requireRole('admin'), adminSensitiveLimiter, auditAdmin('create', 'user'), async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password || password.length < 6) {
            throw new AppError('Valid name, email, and password (min 6 chars) required', 400);
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await AdminUser.create({
            name,
            email: email.toLowerCase(),
            passwordHash,
            role: role === 'admin' ? 'admin' : 'editor',
        });
        res.status(201).json({
            user: { id: user._id, name: user.name, email: user.email, role: user.role },
        });
    }
    catch (err) {
        next(err);
    }
});
export default router;
