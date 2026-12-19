import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Announcement, Organization, Category, CityRegion, Article, Ad, Subscriber, AdminUser, } from '../models/index.js';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { validateBody, slugify, AppError } from '../middleware/errorHandler.js';
import { uploadMiddleware, csvUploadMiddleware, processAndSaveUpload } from '../middleware/upload.js';
import { announcementInputSchema, bulkActionSchema, organizationInputSchema, categoryInputSchema, articleInputSchema, adInputSchema, } from '../validators/schemas.js';
import { ANNOUNCEMENT_CSV_COLUMNS, announcementToCsvRow, parseCsv, toCsv } from '../services/csv.service.js';
const router = Router();
router.use(requireAuth);
router.use(requirePasswordChanged);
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
// Dashboard Stats
router.get('/stats', async (_req, res, next) => {
    try {
        const [totalAnnouncements, publishedCount, expiredCount, draftCount, viewsAgg, adsAgg, subscriberCount, articleCount, topAnnouncements, topAds,] = await Promise.all([
            Announcement.countDocuments(),
            Announcement.countDocuments({ status: 'published' }),
            Announcement.countDocuments({ status: 'expired' }),
            Announcement.countDocuments({ status: 'draft' }),
            Announcement.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
            Ad.aggregate([
                {
                    $group: {
                        _id: null,
                        totalImpressions: { $sum: '$impressions' },
                        totalClicks: { $sum: '$clicks' },
                    },
                },
            ]),
            Subscriber.countDocuments({ active: true }),
            Article.countDocuments(),
            Announcement.find().select('title slug type views status createdAt').sort({ views: -1 }).limit(5).lean(),
            Ad.find().select('title slotId impressions clicks status').sort({ clicks: -1 }).limit(5).lean(),
        ]);
        res.json({
            totalAnnouncements,
            publishedCount,
            expiredCount,
            draftCount,
            totalViews: viewsAgg[0]?.totalViews ?? 0,
            totalAdImpressions: adsAgg[0]?.totalImpressions ?? 0,
            totalAdClicks: adsAgg[0]?.totalClicks ?? 0,
            subscriberCount,
            articleCount,
            topAnnouncements,
            topAds,
        });
    }
    catch (err) {
        next(err);
    }
});
// File upload (PDF / images -> WebP)
router.post('/upload', uploadMiddleware.array('files', 5), async (req, res, next) => {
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
router.get('/announcements', async (req, res, next) => {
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
        res.json({ items, total, page, totalPages: Math.ceil(total / limit) });
    }
    catch (err) {
        next(err);
    }
});
// Export announcements as CSV (admin + editor)
router.get('/announcements/export', async (req, res, next) => {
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
        const rows = items.map((doc) => announcementToCsvRow(doc));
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
router.post('/announcements/import', csvUploadMiddleware.single('file'), async (req, res, next) => {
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
router.get('/announcements/:id', async (req, res, next) => {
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
router.post('/announcements', validateBody(announcementInputSchema), async (req, res, next) => {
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
router.put('/announcements/:id', validateBody(announcementInputSchema), async (req, res, next) => {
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
router.post('/announcements/:id/duplicate', async (req, res, next) => {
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
router.post('/announcements/bulk', validateBody(bulkActionSchema), async (req, res, next) => {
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
router.delete('/announcements/:id', async (req, res, next) => {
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
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/organizations', validateBody(organizationInputSchema), async (req, res, next) => {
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
router.put('/organizations/:id', validateBody(organizationInputSchema), async (req, res, next) => {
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
router.delete('/organizations/:id', requireRole('admin'), async (req, res, next) => {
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
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/categories', validateBody(categoryInputSchema), async (req, res, next) => {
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
router.put('/categories/:id', validateBody(categoryInputSchema), async (req, res, next) => {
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
router.delete('/categories/:id', requireRole('admin'), async (req, res, next) => {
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
// Regions list for dropdowns
router.get('/regions', async (_req, res, next) => {
    try {
        const items = await CityRegion.find().sort({ order: 1 }).lean();
        res.json({ items });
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
router.post('/articles', validateBody(articleInputSchema), async (req, res, next) => {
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
router.put('/articles/:id', validateBody(articleInputSchema), async (req, res, next) => {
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
router.delete('/articles/:id', async (req, res, next) => {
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
// Ads CRUD
router.get('/ads', async (_req, res, next) => {
    try {
        const items = await Ad.find().sort({ slotId: 1, priority: -1, createdAt: -1 }).lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/ads', validateBody(adInputSchema), async (req, res, next) => {
    try {
        const created = await Ad.create(req.body);
        res.status(201).json({ ad: created });
    }
    catch (err) {
        next(err);
    }
});
router.put('/ads/:id', validateBody(adInputSchema), async (req, res, next) => {
    try {
        const updated = await Ad.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated)
            throw new AppError('Ad not found', 404);
        res.json({ ad: updated });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/ads/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const deleted = await Ad.findByIdAndDelete(req.params.id);
        if (!deleted)
            throw new AppError('Ad not found', 404);
        res.json({ message: 'Deleted' });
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
router.post('/users', requireRole('admin'), async (req, res, next) => {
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
