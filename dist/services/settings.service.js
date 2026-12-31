import { AdminSetting, AiSystemPrompt } from '../models/index.js';
import { env } from '../config/env.js';
import { SERVICE_NOTICE } from '../config/serviceNotice.js';
import { toCentimes } from '../utils/money.js';
import { defaultModelFor, isValidModel } from './ai/provider.types.js';
import { AppError } from '../middleware/errorHandler.js';
export async function getOrCreateSettings() {
    let doc = await AdminSetting.findOne({ key: 'global' });
    if (!doc) {
        const aiProvider = isValidProviderName(env.AI_PROVIDER) ? env.AI_PROVIDER : 'openai';
        try {
            doc = await AdminSetting.create({
                key: 'global',
                freeBalanceMad: env.DEFAULT_FREE_BALANCE_MAD,
                applicationPriceMad: env.DEFAULT_APPLICATION_PRICE_MAD,
                analysisFeeMad: env.DEFAULT_ANALYSIS_FEE_MAD,
                cvAnalysisFeeMad: env.DEFAULT_CV_ANALYSIS_FEE_MAD,
                aiProvider,
                aiModel: isValidModel(aiProvider, env.OPENAI_MODEL) && aiProvider === 'openai'
                    ? env.OPENAI_MODEL
                    : isValidModel(aiProvider, env.GROQ_MODEL) && aiProvider === 'groq'
                        ? env.GROQ_MODEL
                        : isValidModel(aiProvider, env.GEMINI_MODEL) && aiProvider === 'gemini'
                            ? env.GEMINI_MODEL
                            : defaultModelFor(aiProvider),
                minMatchScore: env.DEFAULT_MIN_MATCH_SCORE,
                jobMatchThreshold: env.DEFAULT_MIN_MATCH_SCORE,
                maxJobsAnalyzedPerUserPerDay: env.DEFAULT_MAX_JOBS_ANALYZED_PER_USER_PER_DAY,
                maxEmailsPerUserPerDay: env.DEFAULT_MAX_EMAILS_PER_USER_PER_DAY,
                maxAutonomousApplicationsPerDay: env.DEFAULT_MAX_EMAILS_PER_USER_PER_DAY,
            });
        }
        catch (err) {
            if (err?.code === 11000)
                doc = await AdminSetting.findOne({ key: 'global' });
            else
                throw err;
        }
    }
    const legacy = doc;
    if (legacy && (legacy.analysisFeeMad == null || legacy.cancellationFeeMad != null)) {
        const fee = legacy.analysisFeeMad ?? legacy.cancellationFeeMad ?? env.DEFAULT_ANALYSIS_FEE_MAD;
        await AdminSetting.updateOne({ _id: doc._id }, { $set: { analysisFeeMad: fee }, $unset: { cancellationFeeMad: '' } });
        doc = await AdminSetting.findOne({ key: 'global' });
    }
    if (doc && doc.cvAnalysisFeeMad == null) {
        await AdminSetting.updateOne({ _id: doc._id }, { $set: { cvAnalysisFeeMad: env.DEFAULT_CV_ANALYSIS_FEE_MAD } });
        doc = await AdminSetting.findOne({ key: 'global' });
    }
    if (doc) {
        const leg = doc;
        const noticeUpdates = {};
        if (leg.serviceNoticeEnabled == null)
            noticeUpdates.serviceNoticeEnabled = true;
        if (leg.serviceNoticeTitleFr == null)
            noticeUpdates.serviceNoticeTitleFr = SERVICE_NOTICE.title.fr;
        if (leg.serviceNoticeTitleAr == null)
            noticeUpdates.serviceNoticeTitleAr = SERVICE_NOTICE.title.ar;
        if (leg.serviceNoticeMessageFr == null)
            noticeUpdates.serviceNoticeMessageFr = SERVICE_NOTICE.message.fr;
        if (leg.serviceNoticeMessageAr == null)
            noticeUpdates.serviceNoticeMessageAr = SERVICE_NOTICE.message.ar;
        if (Object.keys(noticeUpdates).length > 0) {
            await AdminSetting.updateOne({ _id: doc._id }, { $set: noticeUpdates });
            doc = await AdminSetting.findOne({ key: 'global' });
        }
    }
    return doc;
}
function isValidProviderName(value) {
    return value === 'openai' || value === 'groq' || value === 'gemini';
}
export async function getPricingCents() {
    const s = await getOrCreateSettings();
    return {
        freeBalanceCents: toCentimes(s.freeBalanceMad),
        applicationPriceCents: toCentimes(s.applicationPriceMad),
        analysisFeeCents: toCentimes(s.analysisFeeMad),
        cvAnalysisFeeCents: toCentimes(s.cvAnalysisFeeMad ?? env.DEFAULT_CV_ANALYSIS_FEE_MAD),
        settings: s,
    };
}
export async function getActiveSystemPrompt(serviceKey) {
    const prompt = await AiSystemPrompt.findOne({ service_key: serviceKey, is_active: true });
    if (!prompt)
        throw new AppError(`Aucun prompt actif configuré pour ${serviceKey}`, 500);
    return prompt;
}
export async function getAiGenerationConfig(serviceKey) {
    const [settings, prompt] = await Promise.all([getOrCreateSettings(), getActiveSystemPrompt(serviceKey)]);
    const provider = isValidProviderName(settings.aiProvider) ? settings.aiProvider : 'openai';
    const model = isValidModel(provider, settings.aiModel) ? settings.aiModel : defaultModelFor(provider);
    return { provider, model, systemPrompt: prompt.system_prompt, promptVersion: prompt.version, timeoutMs: env.AI_TIMEOUT_MS };
}
