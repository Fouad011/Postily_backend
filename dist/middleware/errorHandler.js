import { ZodError } from 'zod';
import multer from 'multer';
import mongoose from 'mongoose';
export class AppError extends Error {
    statusCode;
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}
function firstZodMessage(error) {
    const first = error.issues[0];
    if (!first)
        return 'Validation failed';
    return first.message || 'Validation failed';
}
export function validateBody(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            res.status(400).json({
                error: firstZodMessage(result.error),
                details: result.error.flatten().fieldErrors,
            });
            return;
        }
        req.body = result.data;
        next();
    };
}
export function validateQuery(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.query);
        if (!result.success) {
            res.status(400).json({
                error: 'Invalid query parameters',
                details: result.error.flatten().fieldErrors,
            });
            return;
        }
        req.query = result.data;
        next();
    };
}
export function errorHandler(err, _req, res, _next) {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
    }
    if (err instanceof ZodError) {
        res.status(400).json({ error: 'Validation failed', details: err.flatten().fieldErrors });
        return;
    }
    if (err instanceof multer.MulterError) {
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
    }
    if (err instanceof mongoose.Error.CastError) {
        res.status(400).json({ error: 'Invalid resource identifier' });
        return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000) {
        res.status(409).json({ error: 'Duplicate entry (slug or email already exists)' });
        return;
    }
    console.error('Unhandled error:', err instanceof Error ? err.name : 'unknown');
    res.status(500).json({ error: 'Internal server error' });
}
export function slugify(input) {
    return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 120);
}
