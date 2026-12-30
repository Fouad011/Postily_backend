import { Router } from 'express';
import { Announcement, Organization, Category, CityRegion, Article, ContactMessage, } from '../models/index.js';
import { validateBody } from '../middleware/errorHandler.js';
import { contactInputSchema } from '../validators/schemas.js';
import { DIPLOMA_LEVELS, normalizeAnnouncementRefs, normalizeSelectItem } from '../utils/normalize.js';
const router = Router();
router.get('/home', async (_req, res, next) => {
    try {
        const now = new Date();
        const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        // Public listings show both active and expired announcements; drafts stay hidden.
        const baseVisible = { status: { $in: ['published', 'expired'] } };
        const baseActive = { status: 'published' };
        const [featured, latest, closingSoon, articles, categories, regions, organizations, typeCountsRaw, sectorCountsRaw, regionCountsRaw,] = await Promise.all([
            Announcement.find({ ...baseVisible, featured: true })
                .populate('organization', 'name slug logo type')
                .populate('cityRegion', 'cityName regionName slug regionCode')
                .populate('sector', 'name slug')
                .sort({ createdAt: -1 })
                .limit(6)
                .lean(),
            Announcement.find(baseVisible)
                .populate('organization', 'name slug logo type')
                .populate('cityRegion', 'cityName regionName slug regionCode')
                .populate('sector', 'name slug')
                .sort({ createdAt: -1 })
                .limit(12)
                .lean(),
            Announcement.find({
                ...baseActive,
                deadlineDate: { $gte: now, $lte: inSevenDays },
            })
                .populate('organization', 'name slug logo type')
                .populate('cityRegion', 'cityName regionName slug regionCode')
                .populate('sector', 'name slug')
                .sort({ deadlineDate: 1 })
                .limit(6)
                .lean(),
            Article.find({ status: 'published' })
                .populate('category', 'name slug')
                .sort({ publishedAt: -1 })
                .limit(4)
                .lean(),
            Category.find().sort({ order: 1 }).lean(),
            CityRegion.find().sort({ order: 1 }).lean(),
            Organization.find({ featured: true }).sort({ name: 1 }).limit(12).lean(),
            Announcement.aggregate([
                { $match: { status: { $in: ['published', 'expired'] } } },
                { $group: { _id: '$type', count: { $sum: 1 } } },
            ]),
            Announcement.aggregate([
                { $match: { status: { $in: ['published', 'expired'] } } },
                { $group: { _id: '$sector', count: { $sum: 1 } } },
            ]),
            Announcement.aggregate([
                { $match: { status: { $in: ['published', 'expired'] } } },
                { $group: { _id: '$cityRegion', count: { $sum: 1 } } },
            ]),
        ]);
        const countsByType = {
            job: 0,
            concours: 0,
            internship: 0,
            result: 0,
            guide: 0,
        };
        for (const row of typeCountsRaw) {
            countsByType[row._id] = row.count;
        }
        const sectorCountMap = new Map(sectorCountsRaw.map((r) => [String(r._id), r.count]));
        const regionCountMap = new Map(regionCountsRaw.map((r) => [String(r._id), r.count]));
        res.json({
            featured: featured.map(normalizeAnnouncementRefs),
            latest: latest.map(normalizeAnnouncementRefs),
            closingSoon: closingSoon.map(normalizeAnnouncementRefs),
            articles,
            categories: categories.map((c) => normalizeSelectItem({ ...c, count: sectorCountMap.get(String(c._id)) ?? 0 })),
            regions: regions.map((r) => normalizeSelectItem({ ...r, count: regionCountMap.get(String(r._id)) ?? 0 })),
            organizations: organizations.map(normalizeSelectItem),
            countsByType,
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/announcements', async (req, res, next) => {
    try {
        const { q, type, cityRegion, regionCode, sector, diplomaLevel, organization, deadline, status, featured, landingSlug, page = '1', limit = '12', sort = 'latest', } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
        const filter = {};
        if (status === 'expired') {
            filter.status = 'expired';
        }
        else if (status === 'active') {
            filter.status = 'published';
        }
        else {
            // Default (and `status=all`): show active and expired announcements.
            filter.status = { $in: ['published', 'expired'] };
        }
        if (type && ['job', 'concours', 'internship', 'result', 'guide'].includes(type)) {
            filter.type = type;
        }
        if (diplomaLevel && ['none', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat'].includes(diplomaLevel)) {
            filter.diplomaLevel = diplomaLevel;
        }
        if (featured === 'true') {
            filter.featured = true;
        }
        // Resolve slug or ObjectId filters
        if (organization) {
            if (/^[0-9a-fA-F]{24}$/.test(organization)) {
                filter.organization = organization;
            }
            else {
                const orgDoc = await Organization.findOne({ slug: organization }).select('_id').lean();
                if (orgDoc)
                    filter.organization = orgDoc._id;
                else {
                    res.json({ items: [], total: 0, page: pageNum, totalPages: 0 });
                    return;
                }
            }
        }
        if (sector) {
            if (/^[0-9a-fA-F]{24}$/.test(sector)) {
                filter.sector = sector;
            }
            else {
                const catDoc = await Category.findOne({ slug: sector }).select('_id').lean();
                if (catDoc)
                    filter.sector = catDoc._id;
                else {
                    res.json({ items: [], total: 0, page: pageNum, totalPages: 0 });
                    return;
                }
            }
        }
        if (cityRegion) {
            if (/^[0-9a-fA-F]{24}$/.test(cityRegion)) {
                filter.cityRegion = cityRegion;
            }
            else {
                const regDoc = await CityRegion.findOne({ slug: cityRegion }).select('_id').lean();
                if (regDoc)
                    filter.cityRegion = regDoc._id;
                else {
                    res.json({ items: [], total: 0, page: pageNum, totalPages: 0 });
                    return;
                }
            }
        }
        if (regionCode) {
            const matchingRegions = await CityRegion.find({ regionCode }).select('_id').lean();
            filter.cityRegion = { $in: matchingRegions.map((r) => r._id) };
        }
        // Dynamic SEO landing slug resolver (e.g. /concours/ministere-de-linterieur, /emploi/casablanca, /emploi/ingenieur)
        let landingMeta = null;
        if (landingSlug) {
            const [orgMatch, cityMatch, catMatch] = await Promise.all([
                Organization.findOne({ slug: landingSlug }).lean(),
                CityRegion.findOne({ slug: landingSlug }).lean(),
                Category.findOne({ slug: landingSlug }).lean(),
            ]);
            if (orgMatch) {
                filter.organization = orgMatch._id;
                landingMeta = { kind: 'organization', entity: orgMatch };
            }
            else if (cityMatch) {
                filter.cityRegion = cityMatch._id;
                landingMeta = { kind: 'cityRegion', entity: cityMatch };
            }
            else if (catMatch) {
                filter.sector = catMatch._id;
                landingMeta = { kind: 'category', entity: catMatch };
            }
            else {
                // Fallback: treat slug words as tag/keyword search
                const kw = landingSlug.replace(/-/g, ' ');
                filter.$or = [
                    { tags: landingSlug },
                    { 'title.fr': new RegExp(kw, 'i') },
                    { 'title.ar': new RegExp(kw, 'i') },
                ];
                landingMeta = { kind: 'keyword', entity: { slug: landingSlug, label: kw } };
            }
        }
        if (deadline) {
            const now = new Date();
            if (deadline === 'week') {
                filter.deadlineDate = { $gte: now, $lte: new Date(now.getTime() + 7 * 86400000) };
            }
            else if (deadline === 'month') {
                filter.deadlineDate = { $gte: now, $lte: new Date(now.getTime() + 30 * 86400000) };
            }
            else if (deadline === 'active') {
                filter.$and = [
                    ...(filter.$and || []),
                    { $or: [{ deadlineDate: { $gte: now } }, { deadlineDate: null }] },
                ];
            }
        }
        if (q && q.trim().length > 0) {
            const term = q.trim();
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(escaped, 'i');
            filter.$and = [
                ...(filter.$and || []),
                {
                    $or: [
                        { 'title.fr': regex },
                        { 'title.ar': regex },
                        { 'description.fr': regex },
                        { 'description.ar': regex },
                        { tags: regex },
                    ],
                },
            ];
        }
        let sortObj = { featured: -1, createdAt: -1 };
        if (sort === 'deadline')
            sortObj = { deadlineDate: 1, createdAt: -1 };
        else if (sort === 'views')
            sortObj = { views: -1, createdAt: -1 };
        const [items, total] = await Promise.all([
            Announcement.find(filter)
                .populate('organization', 'name slug logo type')
                .populate('cityRegion', 'cityName regionName slug regionCode')
                .populate('sector', 'name slug')
                .sort(sortObj)
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum)
                .lean(),
            Announcement.countDocuments(filter),
        ]);
        res.json({
            items: items.map(normalizeAnnouncementRefs),
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum),
            landingMeta,
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/announcements/:slug', async (req, res, next) => {
    try {
        const doc = await Announcement.findOneAndUpdate({ slug: req.params.slug, status: { $in: ['published', 'expired'] } }, { $inc: { views: 1 } }, { new: true })
            .populate('organization')
            .populate('cityRegion')
            .populate('sector')
            .lean();
        if (!doc) {
            res.status(404).json({ error: 'Announcement not found' });
            return;
        }
        const isExpired = doc.status === 'expired' ||
            (doc.deadlineDate ? new Date(doc.deadlineDate).getTime() < Date.now() : false);
        const related = await Announcement.find({
            _id: { $ne: doc._id },
            status: 'published',
            $or: [
                { sector: doc.sector?._id },
                { cityRegion: doc.cityRegion?._id },
                { type: doc.type },
            ],
        })
            .populate('organization', 'name slug logo type')
            .populate('cityRegion', 'cityName regionName slug')
            .populate('sector', 'name slug')
            .sort({ createdAt: -1 })
            .limit(6)
            .lean();
        res.json({ announcement: normalizeAnnouncementRefs(doc), isExpired, related: related.map(normalizeAnnouncementRefs) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/organizations', async (req, res, next) => {
    try {
        const { type } = req.query;
        const filter = type ? { type } : {};
        const [orgs, counts] = await Promise.all([
            Organization.find(filter).sort({ featured: -1, 'name.fr': 1 }).lean(),
            Announcement.aggregate([
                { $match: { status: 'published' } },
                { $group: { _id: '$organization', count: { $sum: 1 } } },
            ]),
        ]);
        const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
        const items = orgs
            .map((o) => normalizeSelectItem({ ...o, activeCount: countMap.get(String(o._id)) ?? 0 }))
            .filter((o) => o.activeCount > 0);
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.get('/organizations/:slug', async (req, res, next) => {
    try {
        const organization = await Organization.findOne({ slug: req.params.slug }).lean();
        if (!organization) {
            res.status(404).json({ error: 'Organization not found' });
            return;
        }
        const announcements = await Announcement.find({
            organization: organization._id,
            status: { $in: ['published', 'expired'] },
        })
            .populate('cityRegion', 'cityName regionName slug')
            .populate('sector', 'name slug')
            .sort({ createdAt: -1 })
            .limit(30)
            .lean();
        res.json({ organization: normalizeSelectItem(organization), announcements: announcements.map(normalizeAnnouncementRefs) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/categories', async (_req, res, next) => {
    try {
        const items = await Category.find().sort({ order: 1 }).lean();
        res.json({ items: items.map(normalizeSelectItem) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/regions', async (_req, res, next) => {
    try {
        const items = await CityRegion.find().sort({ order: 1 }).lean();
        res.json({ items: items.map(normalizeSelectItem) });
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
router.get('/articles', async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
        const limit = Math.min(30, Math.max(1, parseInt(String(req.query.limit || '9'), 10) || 9));
        const [items, total] = await Promise.all([
            Article.find({ status: 'published' })
                .populate('category', 'name slug')
                .sort({ publishedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Article.countDocuments({ status: 'published' }),
        ]);
        res.json({ items, total, page, totalPages: Math.ceil(total / limit) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/articles/:slug', async (req, res, next) => {
    try {
        const article = await Article.findOneAndUpdate({ slug: req.params.slug, status: 'published' }, { $inc: { views: 1 } }, { new: true })
            .populate('category', 'name slug')
            .lean();
        if (!article) {
            res.status(404).json({ error: 'Article not found' });
            return;
        }
        const related = await Article.find({ _id: { $ne: article._id }, status: 'published' })
            .sort({ publishedAt: -1 })
            .limit(3)
            .lean();
        res.json({ article, related });
    }
    catch (err) {
        next(err);
    }
});
router.post('/contact', validateBody(contactInputSchema), async (req, res, next) => {
    try {
        const { name, email, subject, message } = req.body;
        await ContactMessage.create({ name, email, subject, message });
        res.status(201).json({ message: 'Message received. Our editorial team will reply shortly.' });
    }
    catch (err) {
        next(err);
    }
});
export default router;
