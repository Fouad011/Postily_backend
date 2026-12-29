import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { requireUserAuth } from '../middleware/userAuth.js';
import { privateCvPdfUpload, processAndSavePrivateFile } from '../middleware/privateUpload.js';
import { validateBody } from '../middleware/errorHandler.js';
import { requireAiConsent } from '../middleware/aiConsent.js';
import { cvSchema } from '../validators/user.schemas.js';
import { createOrReplaceCv, deleteCv, getActiveCv } from '../services/cv.service.js';
import { processCvWithAi, extractCvFieldsWithAi } from '../services/cvProcessing.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { User } from '../models/index.js';
const router = Router();
router.use(requireUserAuth);
router.get('/', async (req, res, next) => {
    try {
        const cv = await getActiveCv(req.user.id);
        res.json({ cv });
    }
    catch (err) {
        next(err);
    }
});
router.put('/', validateBody(cvSchema), async (req, res, next) => {
    try {
        const cv = await createOrReplaceCv(req.user.id, req.body);
        await User.findByIdAndUpdate(req.user.id, {
            $set: {
                name: req.body.fullName || undefined,
                phone: req.body.phone || undefined,
                location: req.body.location || undefined,
                professionalTitle: req.body.professionalTitle || undefined,
            }
        });
        res.json({ cv });
    }
    catch (err) {
        next(err);
    }
});
router.post('/upload', requireAiConsent, privateCvPdfUpload.single('cv'), async (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: 'PDF file is required' });
            return;
        }
        const saved = await processAndSavePrivateFile(req.file, 'cv');
        // create/replace CV record; keep structured fields if existing
        const existing = await getActiveCv(req.user.id);
        const payload = existing ? existing.toObject() : {};
        const created = await createOrReplaceCv(req.user.id, payload, saved);
        let cv = created;
        let extracted = created.aiExtracted || null;
        let warning = 'Vérifiez les informations extraites avant d’enregistrer.';
        try {
            const extRes = await extractCvFieldsWithAi(String(created._id), req.user.id);
            cv = extRes.cv;
            extracted = extRes.extracted || extracted;
        }
        catch {
            // keep heuristic extraction if AI field extraction is unavailable
        }
        try {
            cv = await processCvWithAi(String(created._id), req.user.id);
            if (cv.processingStatus === 'ready')
                warning = 'CV analysé. Vérifiez les informations extraites avant d’enregistrer.';
        }
        catch (err) {
            warning = err?.message || warning;
        }
        res.status(201).json({ cv, extracted: extracted || cv.aiProfile || null, warning });
    }
    catch (err) {
        next(err);
    }
});
router.post('/analyze', requireAiConsent, async (req, res, next) => {
    try {
        const current = await getActiveCv(req.user.id);
        if (!current)
            throw new AppError('CV introuvable', 404);
        let extracted = current.aiExtracted || null;
        try {
            const extRes = await extractCvFieldsWithAi(String(current._id), req.user.id);
            extracted = extRes.extracted || extracted;
        }
        catch {
            // keep existing extraction if cv_extraction is unavailable
        }
        const cv = await processCvWithAi(String(current._id), req.user.id);
        res.json({ cv, extracted: extracted || cv.aiExtracted || null });
    }
    catch (err) {
        next(err);
    }
});
router.get('/original', async (req, res, next) => {
    try {
        const cv = await getActiveCv(req.user.id);
        const file = cv?.originalPdf;
        if (!cv || !file?.storagePath) {
            res.status(404).json({ error: 'No CV PDF found' });
            return;
        }
        const storagePath = file.storagePath;
        if (!fs.existsSync(storagePath)) {
            res.status(404).json({ error: 'File missing' });
            return;
        }
        res.setHeader('Content-Type', file.mimeType || 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${path.basename(file.name || 'cv.pdf')}"`);
        fs.createReadStream(storagePath).pipe(res);
    }
    catch (err) {
        next(err);
    }
});
router.delete('/', async (req, res, next) => {
    try {
        const result = await deleteCv(req.user.id);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
export default router;
