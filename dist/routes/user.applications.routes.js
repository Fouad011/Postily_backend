import { Router } from 'express';
import { requireUserAuth } from '../middleware/userAuth.js';
import { JobApplication, Announcement } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { prepareApplication, cancelPreparedApplication, ignorePreparedApplication, restoreIgnoredApplication, sendPreparedApplication, } from '../services/application.service.js';
import { getActiveCv } from '../services/cv.service.js';
import { scoreCvAgainstOffer, generateApplicationEmail } from '../services/ai.service.js';
import { z } from 'zod';
import { validateBody } from '../middleware/errorHandler.js';
import { requireObjectIdParam } from '../middleware/adminSecurity.js';
import { requireAiConsent } from '../middleware/aiConsent.js';
const router = Router();
router.use(requireUserAuth);
const prepareSchema = z.object({
    announcementId: z.string().min(1),
    recipientEmail: z.string().email().optional().or(z.literal('')).default(''),
    emailSubject: z.string().min(3).max(300),
    emailBody: z.string().min(10).max(20000),
    mode: z.literal('semi_auto').optional(),
});
router.get('/', async (req, res, next) => {
    try {
        const items = await JobApplication.find({ user: req.user.id })
            .populate({
            path: 'announcement',
            select: 'title slug type organization cityRegion publicationDate deadlineDate officialLink',
            populate: [
                { path: 'organization', select: 'name' },
                { path: 'cityRegion', select: 'cityName regionName' },
            ],
        })
            .sort({ createdAt: -1 }).limit(200).lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/prepare', validateBody(prepareSchema), async (req, res, next) => {
    try {
        const body = req.body;
        const app = await prepareApplication(req.user.id, body.announcementId, {
            mode: body.mode || 'semi_auto',
            emailSubject: body.emailSubject,
            emailBody: body.emailBody,
            recipientEmail: body.recipientEmail || undefined,
        });
        res.status(201).json({ application: app });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/cancel', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const app = await cancelPreparedApplication(req.user.id, String(req.params.id));
        res.json({ application: app });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/ignore', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const app = await ignorePreparedApplication(req.user.id, String(req.params.id));
        res.json({ application: app });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/restore', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const app = await restoreIgnoredApplication(req.user.id, String(req.params.id));
        res.json({ application: app });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/send', requireObjectIdParam('id'), async (req, res, next) => {
    try {
        const app = await sendPreparedApplication(req.user.id, String(req.params.id));
        res.json({ application: app });
    }
    catch (err) {
        next(err);
    }
});
router.post('/match-preview', requireAiConsent, async (req, res, next) => {
    try {
        const announcementId = String(req.body?.announcementId || '');
        const ann = await Announcement.findById(announcementId).populate('organization', 'name').populate('sector', 'name').lean();
        if (!ann)
            throw new AppError('Announcement not found', 404);
        const cv = await getActiveCv(req.user.id);
        if (!cv)
            throw new AppError('Créez votre CV avant de préparer une candidature', 400);
        const offer = {
            title: ann.title?.fr || ann.title?.ar || '',
            organization: ann.organization?.name?.fr || ann.organization?.name?.ar || '',
            location: ann.cityRegion?.cityName?.fr || ann.cityRegion?.cityName?.ar || '',
            description: ann.description?.fr || ann.description?.ar || '',
            requirements: ann.requirements?.fr || ann.requirements?.ar || '',
            diplomaLevel: ann.diplomaLevel || '',
            type: ann.type || '',
        };
        const scored = scoreCvAgainstOffer(cv, offer);
        const email = await generateApplicationEmail(cv, offer, 'fr');
        res.json({
            score: scored.score,
            reasons: scored.reasons,
            missing: scored.missing,
            emailSubject: email.subject,
            emailBody: email.body,
            recipientEmail: ann.applicationEmail || '',
            announcement: ann,
        });
    }
    catch (err) {
        next(err);
    }
});
export default router;
