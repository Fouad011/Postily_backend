import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';
// Stored outside /uploads static mount to prevent public access.
export const PRIVATE_UPLOADS_DIR = path.resolve(process.cwd(), 'storage', 'private');
if (!fs.existsSync(PRIVATE_UPLOADS_DIR)) {
    fs.mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
}
const ALLOWED_RECEIPT_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_PDF_ONLY = new Set(['application/pdf']);
function makeStorage(subdir, allowed) {
    const dir = path.join(PRIVATE_UPLOADS_DIR, subdir);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    return multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
        fileFilter: (_req, file, cb) => {
            if (allowed.has(file.mimetype))
                cb(null, true);
            else
                cb(new AppError('Invalid file type', 400));
        },
    });
}
export const privateReceiptUpload = makeStorage('receipts', ALLOWED_RECEIPT_TYPES);
export const privateCvPdfUpload = makeStorage('cv', ALLOWED_PDF_ONLY);
export async function processAndSavePrivateFile(file, subdir) {
    const dir = path.join(PRIVATE_UPLOADS_DIR, subdir);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    const id = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(file.originalname || '').toLowerCase() || (file.mimetype === 'application/pdf' ? '.pdf' : '');
    const safeBase = path.basename(file.originalname, path.extname(file.originalname)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    const filename = `${Date.now()}-${id}-${safeBase}${ext}`;
    const storagePath = path.join(dir, filename);
    await fs.promises.writeFile(storagePath, file.buffer);
    return {
        name: file.originalname,
        url: `/api/user/files/${subdir}/${filename}`,
        storagePath,
        mimeType: file.mimetype,
        size: file.buffer.length,
    };
}
export function resolvePrivateStoragePath(subdir, filename) {
    const safeName = path.basename(filename);
    const full = path.join(PRIVATE_UPLOADS_DIR, subdir, safeName);
    const root = path.join(PRIVATE_UPLOADS_DIR, subdir) + path.sep;
    if (!full.startsWith(root))
        return null;
    return full;
}
