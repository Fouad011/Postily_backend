import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AdminUser } from '../models/index.js';
export async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    const token = authHeader.slice(7);
    try {
        const payload = jwt.verify(token, env.JWT_SECRET);
        const user = await AdminUser.findById(payload.sub)
            .select('name email role active mustChangePassword')
            .lean();
        if (!user || !user.active) {
            res.status(401).json({ error: 'Invalid or inactive account' });
            return;
        }
        req.admin = {
            id: String(user._id),
            email: user.email,
            name: user.name,
            role: user.role,
            mustChangePassword: Boolean(user.mustChangePassword),
        };
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}
// Blocks the admin panel until a freshly created account has replaced its initial password.
export function requirePasswordChanged(req, res, next) {
    if (req.admin?.mustChangePassword) {
        res.status(403).json({
            error: 'Password change required before accessing the admin panel.',
            code: 'PASSWORD_CHANGE_REQUIRED',
        });
        return;
    }
    next();
}
export function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.admin) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        if (!roles.includes(req.admin.role)) {
            res.status(403).json({ error: 'Insufficient permissions' });
            return;
        }
        next();
    };
}
