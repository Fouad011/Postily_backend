import { z } from 'zod';
import { CONSENT_VERSION } from '../config/consent.js';
export const consentAcceptanceSchema = z.object({
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Vous devez accepter les conditions d’utilisation.' }) }),
    acceptPrivacy: z.literal(true, { errorMap: () => ({ message: 'Vous devez accepter la politique de confidentialité.' }) }),
    acceptAiProcessing: z.literal(true, { errorMap: () => ({ message: 'Vous devez accepter le traitement de votre CV par l’IA.' }) }),
    version: z.literal(CONSENT_VERSION, { errorMap: () => ({ message: 'Version de consentement obsolète, rechargez la page.' }) }),
});
export const userRegisterSchema = z.object({
    name: z.string().min(2).max(120),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    phone: z.string().max(40).optional().default(''),
    location: z.string().max(120).optional().default(''),
    professionalTitle: z.string().max(120).optional().default(''),
    preferredLanguage: z.enum(['fr', 'ar']).optional().default('fr'),
}).merge(consentAcceptanceSchema);
export const userLoginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});
export const userProfileUpdateSchema = z.object({
    name: z.string().min(2).max(120).optional(),
    phone: z.string().max(40).optional(),
    location: z.string().max(120).optional(),
    professionalTitle: z.string().max(120).optional(),
    preferredLanguage: z.enum(['fr', 'ar']).optional(),
    agentMode: z.enum(['paused', 'semi_auto', 'auto']).optional(),
    autonomousEnabled: z.boolean().optional(),
    maxAutonomousApplicationsPerDay: z.coerce.number().int().min(0).max(100).optional(),
    minMatchScore: z.coerce.number().int().min(0).max(100).optional(),
    maxAgeWithoutDeadlineDays: z.coerce.number().int().refine((v) => v === 30 || v === 90, {
        message: 'maxAgeWithoutDeadlineDays must be 30 or 90',
    }).optional(),
    preferredOfferType: z.enum(['all', 'job', 'internship']).optional(),
});
const stringList = z.preprocess((v) => Array.isArray(v) ? v : (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : []), z.array(z.string().max(120)));
const languageList = z.preprocess((v) => {
    if (!Array.isArray(v))
        return [];
    return v.map((item) => {
        if (typeof item === 'string') {
            const [language, level] = item.split(/[-–:]/).map((x) => x.trim());
            return { language: language || item, level: level || '' };
        }
        return { language: item?.language || item?.name || '', level: item?.level || '' };
    });
}, z.array(z.object({ language: z.string().max(120).optional().default(''), level: z.string().max(120).optional().default('') })));
const certificationList = z.preprocess((v) => {
    if (!Array.isArray(v))
        return [];
    return v.map((item) => typeof item === 'string' ? ({ title: item, issuer: '', date: '' }) : ({ title: item?.title || item?.name || '', issuer: item?.issuer || item?.organization || '', date: item?.date || item?.year || '' }));
}, z.array(z.object({ title: z.string().max(200).optional().default(''), issuer: z.string().max(200).optional().default(''), date: z.string().max(60).optional().default('') })));
export const cvSchema = z.object({
    fullName: z.string().max(200).optional().default(''),
    email: z.string().max(200).optional().default(''),
    phone: z.string().max(60).optional().default(''),
    address: z.string().max(300).optional().default(''),
    location: z.string().max(120).optional().default(''),
    linkedIn: z.string().max(300).optional().default(''),
    portfolio: z.string().max(300).optional().default(''),
    professionalTitle: z.string().max(200).optional().default(''),
    summary: z.string().max(10000).optional().default(''),
    education: z.array(z.object({
        degree: z.string().max(200).optional().default(''),
        school: z.string().max(200).optional().default(''),
        location: z.string().max(120).optional().default(''),
        startDate: z.string().max(40).optional().default(''),
        endDate: z.string().max(40).optional().default(''),
        description: z.string().max(2000).optional().default(''),
    })).optional().default([]),
    experience: z.array(z.object({
        title: z.string().max(200).optional().default(''),
        company: z.string().max(200).optional().default(''),
        location: z.string().max(120).optional().default(''),
        startDate: z.string().max(40).optional().default(''),
        endDate: z.string().max(40).optional().default(''),
        current: z.boolean().optional().default(false),
        description: z.string().max(4000).optional().default(''),
    })).optional().default([]),
    skills: stringList.optional().default([]),
    personalSkills: stringList.optional().default([]),
    languages: languageList.optional().default([]),
    certifications: certificationList.optional().default([]),
    projects: z.array(z.object({
        name: z.string().max(200).optional().default(''),
        description: z.string().max(4000).optional().default(''),
        link: z.string().max(500).optional().default(''),
    })).optional().default([]),
    interests: z.string().max(3000).optional().default(''),
    otherInformation: z.string().max(5000).optional().default(''),
});
export const rechargeRequestSchema = z.object({
    fullName: z.string().min(2).max(120),
    accountEmail: z.string().email(),
    amountMad: z.coerce.number().positive().max(100000),
    bankReference: z.string().min(2).max(120),
    transferDate: z.coerce.date(),
    selectedAmountMad: z.coerce.number().positive().max(100000),
});
export const adminSettingsSchema = z.object({
    freeBalanceMad: z.coerce.number().min(0).max(100000).optional(),
    applicationPriceMad: z.coerce.number().min(0).max(10000).optional(),
    analysisFeeMad: z.coerce.number().min(0).max(10000).optional(),
    cvAnalysisFeeMad: z.coerce.number().min(0).max(10000).optional(),
    bankName: z.string().max(200).optional(),
    bankAccountName: z.string().max(200).optional(),
    bankAccountIban: z.string().max(80).optional(),
    bankAccountRib: z.string().max(120).optional(),
    bankSwift: z.string().max(40).optional(),
    bankInstructions: z.string().max(5000).optional(),
    aiProvider: z.enum(['openai', 'groq', 'gemini']).optional(),
    aiModel: z.string().trim().max(120).optional(),
    minMatchScore: z.coerce.number().min(0).max(100).optional(),
    maxJobsAnalyzedPerUserPerDay: z.coerce.number().int().min(0).max(1000).optional(),
    maxEmailsPerUserPerDay: z.coerce.number().int().min(0).max(1000).optional(),
    maxAutonomousApplicationsPerDay: z.coerce.number().int().min(0).max(1000).optional(),
    maxAutonomousApplicationsPerRun: z.coerce.number().int().min(0).max(100).optional(),
    jobMatchThreshold: z.coerce.number().min(0).max(100).optional(),
    autonomousEnabledGlobal: z.boolean().optional(),
    serviceNoticeEnabled: z.boolean().optional(),
    serviceNoticeTitleFr: z.string().max(300).optional(),
    serviceNoticeTitleAr: z.string().max(300).optional(),
    serviceNoticeMessageFr: z.string().max(3000).optional(),
    serviceNoticeMessageAr: z.string().max(3000).optional(),
});
export const adminPromptUpsertSchema = z.object({
    service_key: z.enum(['cv_processing', 'cv_extraction', 'job_matching', 'email_generation']),
    system_prompt: z.string().trim().min(10).max(20000),
    activate: z.boolean().default(true),
});
export const adminPromptActivateSchema = z.object({
    version: z.coerce.number().int().min(1),
});
