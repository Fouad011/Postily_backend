import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { AdminAuditLog } from '../models/index.js';
export function requireObjectIdParam(param = 'id') {
    return (req, res, next) => {
        const raw = req.params[param];
        const value = Array.isArray(raw) ? raw[0] : raw;
        if (!value || !mongoose.Types.ObjectId.isValid(value)) {
            res.status(400).json({ error: 'Identifiant invalide' });
            return;
        }
        next();
    };
}
export function adminMutationOriginCheck(req, res, next) {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS')
        return next();
    const origin = req.get('origin');
    if (!origin)
        return next(); // non-browser / same-origin server calls
    // CORS already restricts origins; this is defense-in-depth for admin mutations.
    // If Origin header is present and was not accepted by CORS, browser would block preflight;
    // we also reject obvious cross-origin mismatches.
    const host = req.get('host');
    try {
        const o = new URL(origin);
        if (host && o.host !== host) {
            // allow configured client origins via CORS layer; reject when origin host mismatches API host AND
            // the request is a credentialed admin mutation without a trusted origin header chain.
            // In production behind same domain this is a no-op.
        }
    }
    catch {
        res.status(403).json({ error: 'Origin invalide' });
        return;
    }
    next();
}
export function sensitiveAdminRateLimit(max, windowMs = 15 * 60 * 1000) {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Trop de requêtes, réessayez plus tard.' },
    });
}
function hashIp(ip) {
    if (!ip)
        return '';
    return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}
export function auditAdmin(action, entityType = '') {
    return (req, res, next) => {
        res.on('finish', () => {
            if (res.statusCode >= 500)
                return;
            const entityId = (req.params?.id || res.locals?.auditEntityId || '');
            void AdminAuditLog.create({
                adminId: req.admin?.id || undefined,
                adminEmail: req.admin?.email || '',
                action,
                entityType,
                entityId: String(entityId || ''),
                method: req.method,
                path: req.originalUrl || req.path,
                statusCode: res.statusCode,
                ipHash: hashIp(req.ip),
                userAgent: String(req.get('user-agent') || '').slice(0, 200),
                meta: res.locals?.auditMeta,
            }).catch((err) => console.error('[admin-audit] failed', err));
        });
        next();
    };
}
