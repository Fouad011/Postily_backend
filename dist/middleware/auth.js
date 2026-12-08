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
        const user = await AdminUser.findById(payload.sub).select('name email role active').lean();
        if (!user || !user.active) {
            res.status(401).json({ error: 'Invalid or inactive account' });
            return;
        }
        req.admin = {
            id: String(user._id),
            email: user.email,
            name: user.name,
            role: user.role,
        };
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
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
