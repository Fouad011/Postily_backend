import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_PDF_TYPES = new Set(['application/pdf']);
export const uploadMiddleware = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
        files: 5,
    },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_IMAGE_TYPES.has(file.mimetype) || ALLOWED_PDF_TYPES.has(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new AppError('Only PDF, JPEG, PNG, GIF and WebP files are allowed', 400));
        }
    },
});
const ALLOWED_CSV_TYPES = new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
    'application/octet-stream',
]);
export const csvUploadMiddleware = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
        files: 1,
    },
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        if (ext === '.csv' || ALLOWED_CSV_TYPES.has(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new AppError('Only CSV files are allowed', 400));
        }
    },
});
export async function processAndSaveUpload(file) {
    const id = crypto.randomBytes(8).toString('hex');
    const safeBase = path
        .basename(file.originalname, path.extname(file.originalname))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
    if (ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
        const filename = `${Date.now()}-${id}-${safeBase}.webp`;
        const outPath = path.join(UPLOADS_DIR, filename);
        const webpBuffer = await sharp(file.buffer)
            .rotate()
            .resize({ width: 1600, withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
        await fs.promises.writeFile(outPath, webpBuffer);
        return {
            name: `${safeBase}.webp`,
            url: `/uploads/${filename}`,
            mimeType: 'image/webp',
            size: webpBuffer.length,
        };
    }
    // PDF file
    const filename = `${Date.now()}-${id}-${safeBase}.pdf`;
    const outPath = path.join(UPLOADS_DIR, filename);
    await fs.promises.writeFile(outPath, file.buffer);
    return {
        name: file.originalname,
        url: `/uploads/${filename}`,
        mimeType: 'application/pdf',
        size: file.buffer.length,
    };
}
