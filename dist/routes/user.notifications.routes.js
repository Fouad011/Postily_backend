import { Router } from 'express';
import { requireUserAuth } from '../middleware/userAuth.js';
import { Notification } from '../models/index.js';
const router = Router();
router.use(requireUserAuth);
router.get('/', async (req, res, next) => {
    try {
        const items = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(100).lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/read', async (req, res, next) => {
    try {
        await Notification.updateOne({ _id: req.params.id, user: req.user.id }, { $set: { readAt: new Date() } });
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
export default router;
