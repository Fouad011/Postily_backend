import { Router } from 'express';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { adminMutationOriginCheck, auditAdmin, sensitiveAdminRateLimit } from '../middleware/adminSecurity.js';
import { validateBody } from '../middleware/errorHandler.js';
import { adminSettingsSchema, adminPromptUpsertSchema, adminPromptActivateSchema, } from '../validators/user.schemas.js';
import { getOrCreateSettings } from '../services/settings.service.js';
import { aiKeyStatus } from '../services/ai/adapters.js';
import { ALLOWED_MODELS, defaultModelFor, isValidModel, isValidProvider } from '../services/ai/provider.types.js';
import { AI_SERVICE_KEYS, AiSystemPrompt } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
const router = Router();
router.use(requireAuth, requirePasswordChanged, requireRole('admin'), adminMutationOriginCheck);
async function aiStatus() {
    const [settings, activePrompts] = await Promise.all([
        getOrCreateSettings(),
        AiSystemPrompt.find({ is_active: true }).lean(),
    ]);
    const prompts = Object.fromEntries(AI_SERVICE_KEYS.map((key) => {
        const doc = activePrompts.find((p) => p.service_key === key);
        return [key, doc ? { version: doc.version, configured: true } : { version: null, configured: false }];
    }));
    return {
        keys: aiKeyStatus(),
        models: ALLOWED_MODELS,
        selectedProvider: settings.aiProvider,
        selectedModel: settings.aiModel,
        selectedKeyStatus: aiKeyStatus()[settings.aiProvider],
        prompts,
    };
}
router.get('/', async (_req, res, next) => {
    try {
        const [settings, ai] = await Promise.all([getOrCreateSettings(), aiStatus()]);
        res.json({ settings, ai });
    }
    catch (err) {
        next(err);
    }
});
router.put('/', requireRole('admin'), sensitiveAdminRateLimit(30), auditAdmin('update', 'settings'), validateBody(adminSettingsSchema), async (req, res, next) => {
    try {
        const settings = await getOrCreateSettings();
        const body = { ...req.body };
        const provider = body.aiProvider || settings.aiProvider;
        if (!isValidProvider(provider))
            throw new AppError('Fournisseur IA invalide', 400);
        if (body.aiProvider && body.aiProvider !== settings.aiProvider && !body.aiModel) {
            body.aiModel = defaultModelFor(body.aiProvider);
        }
        const model = body.aiModel || settings.aiModel;
        if (!model || !isValidModel(provider, model)) {
            throw new AppError(`Modèle non autorisé pour le fournisseur ${provider}`, 400);
        }
        if (body.minMatchScore !== undefined)
            body.jobMatchThreshold = body.minMatchScore;
        else if (body.jobMatchThreshold !== undefined)
            body.minMatchScore = body.jobMatchThreshold;
        Object.assign(settings, body, { updatedBy: req.admin.id });
        if (settings.autonomousEnabledGlobal && aiKeyStatus()[settings.aiProvider] !== 'configured') {
            throw new AppError(`La clé API du fournisseur ${settings.aiProvider} est absente du serveur.`, 400);
        }
        await settings.save();
        res.json({ settings, ai: await aiStatus() });
    }
    catch (err) {
        next(err);
    }
});
router.get('/ai/status', async (_req, res, next) => {
    try {
        res.json(await aiStatus());
    }
    catch (err) {
        next(err);
    }
});
router.get('/ai/prompts', async (_req, res, next) => {
    try {
        const prompts = await AiSystemPrompt.find().sort({ service_key: 1, version: -1 }).lean();
        res.json({ prompts });
    }
    catch (err) {
        next(err);
    }
});
router.post('/ai/prompts', requireRole('admin'), sensitiveAdminRateLimit(30), auditAdmin('create', 'ai_system_prompt'), validateBody(adminPromptUpsertSchema), async (req, res, next) => {
    try {
        const { service_key, system_prompt, activate } = req.body;
        const last = await AiSystemPrompt.findOne({ service_key }).sort({ version: -1 }).lean();
        const version = (last?.version || 0) + 1;
        if (activate)
            await AiSystemPrompt.updateMany({ service_key, is_active: true }, { $set: { is_active: false } });
        const created = await AiSystemPrompt.create({
            service_key,
            system_prompt,
            version,
            is_active: activate,
            createdBy: req.admin.id,
        });
        res.status(201).json({ prompt: created });
    }
    catch (err) {
        if (err?.code === 11000)
            return next(new AppError('Version de prompt déjà existante, réessayez.', 409));
        next(err);
    }
});
router.post('/ai/prompts/activate', requireRole('admin'), sensitiveAdminRateLimit(30), auditAdmin('activate', 'ai_system_prompt'), validateBody(adminPromptActivateSchema), async (req, res, next) => {
    try {
        const { version } = req.body;
        const service_key = String(req.query.service_key || '');
        if (!AI_SERVICE_KEYS.includes(service_key))
            throw new AppError('Service IA invalide', 400);
        const target = await AiSystemPrompt.findOne({ service_key, version });
        if (!target)
            throw new AppError('Version de prompt introuvable', 404);
        await AiSystemPrompt.updateMany({ service_key, is_active: true }, { $set: { is_active: false } });
        await AiSystemPrompt.updateOne({ service_key, version }, { $set: { is_active: true } });
        res.json({ prompt: { ...target.toObject(), is_active: true } });
    }
    catch (err) {
        next(err);
    }
});
export default router;
