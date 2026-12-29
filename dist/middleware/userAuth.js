import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
export async function requireUserAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    const token = authHeader.slice(7);
    try {
        const payload = jwt.verify(token, env.USER_JWT_SECRET);
        if (payload.kind !== 'user') {
            res.status(401).json({ error: 'Invalid token' });
            return;
        }
        const user = await User.findById(payload.sub).select('name email active').lean();
        if (!user || !user.active) {
            res.status(401).json({ error: 'Invalid or inactive account' });
            return;
        }
        req.user = { id: String(user._id), email: user.email, name: user.name };
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}
