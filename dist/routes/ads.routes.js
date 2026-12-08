import { Router } from 'express';
import { Ad } from '../models/index.js';
import { env } from '../config/env.js';
const router = Router();
router.get('/:slotId', async (req, res, next) => {
    try {
        const { slotId } = req.params;
        const now = new Date();
        const candidates = await Ad.find({
            slotId,
            status: 'active',
            startDate: { $lte: now },
            endDate: { $gte: now },
        })
            .sort({ priority: -1, createdAt: -1 })
            .limit(5)
            .lean();
        let selected = null;
        if (candidates.length > 0) {
            // Weighted random pick using priority so high priority wins most often
            const totalWeight = candidates.reduce((sum, ad) => sum + (ad.priority || 1), 0);
            let roll = Math.random() * totalWeight;
            for (const ad of candidates) {
                roll -= ad.priority || 1;
                if (roll <= 0) {
                    selected = ad;
                    break;
                }
            }
            if (!selected)
                selected = candidates[0];
        }
        res.json({
            ad: selected,
            adsensePublisherId: env.ADSENSE_PUBLISHER_ID && env.ADSENSE_PUBLISHER_ID !== 'pub-0000000000000000'
                ? env.ADSENSE_PUBLISHER_ID
                : null,
        });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/impression', async (req, res, next) => {
    try {
        await Ad.findByIdAndUpdate(req.params.id, { $inc: { impressions: 1 } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/click', async (req, res, next) => {
    try {
        await Ad.findByIdAndUpdate(req.params.id, { $inc: { clicks: 1 } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
