import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { AdminUser } from '../models/index.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { loginSchema } from '../validators/schemas.js';
const router = Router();
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Too many login attempts, please try again later.' },
});
router.post('/login', loginLimiter, validateBody(loginSchema), async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await AdminUser.findOne({ email: email.toLowerCase() });
        if (!user || !user.active) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }
        user.lastLoginAt = new Date();
        await user.save();
        const token = jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
        res.json({
            token,
            user: {
                id: String(user._id),
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.admin });
});
export default router;
