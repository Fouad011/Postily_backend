import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { resolvePrivateStoragePath } from '../middleware/privateUpload.js';
import { AppError } from '../middleware/errorHandler.js';
import { escapeRegex } from '../utils/escapeRegex.js';
const router = Router();
router.use(requireAuth, requirePasswordChanged, requireRole('admin', 'editor'));
router.get('/receipts/:filename', async (req, res, next) => {
    try {
        const { PaymentRequest } = await import('../models/index.js');
        const filename = String(req.params.filename);
        const pr = await PaymentRequest.findOne({ 'receipt.storagePath': { $regex: `${escapeRegex(filename)}$` } }).lean();
        if (!pr)
            throw new AppError('Not found', 404);
        const full = resolvePrivateStoragePath('receipts', filename);
        if (!full || !fs.existsSync(full))
            throw new AppError('Not found', 404);
        res.sendFile(path.resolve(full));
    }
    catch (err) {
        next(err);
    }
});
export default router;
