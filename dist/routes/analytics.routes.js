import { Router } from 'express';
import { z } from 'zod';
import { recordAnalyticsEvent } from '../services/analytics.service.js';
const router = Router();
const eventSchema = z.object({
    type: z.enum(['page_view', 'announcement_view', 'apply_click', 'search', 'article_view']),
    itemId: z.string().max(80).optional().default(''),
    itemType: z.string().max(40).optional().default(''),
    path: z.string().max(300).optional().default(''),
    searchQuery: z.string().max(120).optional().default(''),
    searchResultsCount: z.number().int().min(0).max(100000).optional(),
    sessionId: z.string().min(8).max(120),
});
router.post('/event', async (req, res) => {
    const parsed = eventSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid payload' });
        return;
    }
    try {
        await recordAnalyticsEvent(req, parsed.data);
        res.status(204).end();
    }
    catch (err) {
        // Never break UX because of analytics.
        console.error('[analytics] event error', err);
        res.status(204).end();
    }
});
export default router;
