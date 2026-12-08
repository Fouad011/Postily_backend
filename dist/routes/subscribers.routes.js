import { Router } from 'express';
import crypto from 'crypto';
import { Subscriber } from '../models/index.js';
import { validateBody } from '../middleware/errorHandler.js';
import { subscriberInputSchema } from '../validators/schemas.js';
const router = Router();
router.post('/', validateBody(subscriberInputSchema), async (req, res, next) => {
    try {
        const data = req.body;
        const token = crypto.randomBytes(20).toString('hex');
        const subscriber = await Subscriber.findOneAndUpdate({ email: data.email.toLowerCase(), type: data.type }, {
            $set: {
                frequency: data.frequency,
                language: data.language,
                categories: data.categories,
                cityRegions: data.cityRegions,
                active: true,
            },
            $setOnInsert: { unsubscribeToken: token },
        }, { upsert: true, new: true });
        res.status(201).json({
            message: 'Subscribed successfully',
            subscriber: {
                email: subscriber.email,
                type: subscriber.type,
                frequency: subscriber.frequency,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/unsubscribe/:token', async (req, res, next) => {
    try {
        const sub = await Subscriber.findOneAndUpdate({ unsubscribeToken: req.params.token }, { $set: { active: false } }, { new: true });
        if (!sub) {
            res.status(404).json({ error: 'Subscription not found' });
            return;
        }
        res.json({ message: 'Unsubscribed successfully' });
    }
    catch (err) {
        next(err);
    }
});
export default router;
