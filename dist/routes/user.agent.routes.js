import { Router } from 'express';
import { requireUserAuth } from '../middleware/userAuth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { z } from 'zod';
import { getAgentOverview, runAutonomousForUser, runSemiAutoForUser } from '../services/agentRunner.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { requireAiConsent } from '../middleware/aiConsent.js';
const router = Router();
router.use(requireUserAuth);
router.use(requireAiConsent);
const runSchema = z.object({
    limit: z.coerce.number().int().min(1).max(20).optional().default(10),
});
router.get('/overview', async (req, res, next) => {
    try {
        const overview = await getAgentOverview(req.user.id);
        if (!overview)
            throw new AppError('User not found', 404);
        res.json(overview);
    }
    catch (err) {
        next(err);
    }
});
router.post('/run', validateBody(runSchema), async (req, res, next) => {
    try {
        const body = req.body;
        const overview = await getAgentOverview(req.user.id);
        if (!overview)
            throw new AppError('User not found', 404);
        if (!overview.gmail.connected)
            throw new AppError('Connectez votre Gmail avant d’activer l’agent', 400);
        if (overview.mode === 'paused')
            throw new AppError('L’agent est en pause', 400);
        if (overview.mode === 'semi_auto') {
            const result = await runSemiAutoForUser(req.user.id, body.limit);
            res.json({ mode: 'semi_auto', ...result });
            return;
        }
        const result = await runAutonomousForUser(req.user.id);
        res.json({ mode: 'auto', ...result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/scan', validateBody(runSchema), async (req, res, next) => {
    try {
        const body = req.body;
        const result = await runSemiAutoForUser(req.user.id, body.limit);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
router.post('/run-autonomous', async (req, res, next) => {
    try {
        const result = await runAutonomousForUser(req.user.id);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
export default router;
