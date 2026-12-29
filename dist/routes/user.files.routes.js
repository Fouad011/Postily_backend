import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { requireUserAuth } from '../middleware/userAuth.js';
import { resolvePrivateStoragePath } from '../middleware/privateUpload.js';
import { PaymentRequest } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { escapeRegex } from '../utils/escapeRegex.js';
const router = Router();
router.use(requireUserAuth);
router.get('/:subdir/:filename', async (req, res, next) => {
    try {
        const subdir = String(req.params.subdir);
        const filename = String(req.params.filename);
        if (subdir !== 'receipts')
            throw new AppError('Not found', 404);
        const pr = await PaymentRequest.findOne({
            user: req.user.id,
            'receipt.storagePath': { $regex: `${escapeRegex(filename)}$` },
        }).lean();
        if (!pr)
            throw new AppError('Not found', 404);
        const full = resolvePrivateStoragePath(subdir, filename);
        if (!full || !fs.existsSync(full))
            throw new AppError('Not found', 404);
        res.sendFile(path.resolve(full));
    }
    catch (err) {
        next(err);
    }
});
export default router;
