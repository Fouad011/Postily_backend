import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { AdminUser } from '../models/index.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { changePasswordSchema, loginSchema } from '../validators/schemas.js';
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
                mustChangePassword: Boolean(user.mustChangePassword),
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
// Available even when mustChangePassword is true - this is the only way to clear the flag.
router.post('/change-password', loginLimiter, requireAuth, validateBody(changePasswordSchema), async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await AdminUser.findById(req.admin.id);
        if (!user || !user.active) {
            res.status(401).json({ error: 'Invalid or inactive account' });
            return;
        }
        const currentValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!currentValid) {
            res.status(400).json({ error: 'Current password is incorrect' });
            return;
        }
        const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
        if (isSamePassword) {
            res.status(400).json({ error: 'New password must be different from the current password' });
            return;
        }
        user.passwordHash = await bcrypt.hash(newPassword, 12);
        user.mustChangePassword = false;
        user.passwordChangedAt = new Date();
        await user.save();
        res.json({
            success: true,
            user: {
                id: String(user._id),
                name: user.name,
                email: user.email,
                role: user.role,
                mustChangePassword: false,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
export default router;
