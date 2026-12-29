import { z } from 'zod';
import { ADSENSE_DISALLOWED_SLOTS, CAMPAIGN_SLOTS, containsForbiddenHtml } from '../services/campaign.service.js';
import { normalizePublisherId } from '../services/adsense.service.js';
const bilingualRequired = z.object({
    ar: z.string().min(1, 'Arabic text is required'),
    fr: z.string().min(1, 'French text is required'),
});
const bilingualOptional = z
    .object({
    ar: z.string().optional().default(''),
    fr: z.string().optional().default(''),
})
    .optional()
    .default({ ar: '', fr: '' });
export const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
});
export const changePasswordSchema = z.object({
    currentPassword: z.string().min(6),
    newPassword: z.string().min(6),
});
export const announcementInputSchema = z.object({
    title: bilingualRequired,
    slug: z.string().optional(),
    type: z.enum(['job', 'concours', 'internship', 'result', 'guide']),
    organization: z.string().min(1),
    cityRegion: z.string().min(1),
    sector: z.string().min(1),
    diplomaLevel: z.enum(['none', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat']),
    contractType: z
        .enum(['cdi', 'cdd', 'anapec', 'stage', 'freelance', 'fonction_publique', 'other'])
        .optional()
        .default('fonction_publique'),
    profile: bilingualOptional,
    numberOfPositions: z.coerce.number().int().min(0).optional().default(1),
    publicationDate: z.coerce.date().optional(),
    deadlineDate: z.coerce.date().nullable().optional(),
    examDate: z.coerce.date().nullable().optional(),
    description: bilingualRequired,
    requirements: bilingualOptional,
    howToApply: bilingualOptional,
    officialLink: z.string().optional().default(''),
    applicationEmail: z.string().max(200).optional().default(''),
    attachments: z
        .array(z.object({
        name: z.string(),
        url: z.string(),
        mimeType: z.string(),
        size: z.number().optional(),
    }))
        .optional()
        .default([]),
    source: z.string().optional().default(''),
    status: z.enum(['draft', 'published', 'expired']).optional().default('published'),
    featured: z.boolean().optional().default(false),
    tags: z.array(z.string()).optional().default([]),
});
export const bulkActionSchema = z.object({
    ids: z.array(z.string().min(1)).min(1),
    action: z.enum(['publish', 'expire', 'delete', 'feature', 'unfeature']),
});
export const organizationInputSchema = z.object({
    name: bilingualRequired,
    slug: z.string().optional(),
    type: z.enum(['ministry', 'public_office', 'private_company', 'institution']),
    logo: z.string().optional().default(''),
    website: z.string().optional().default(''),
    description: bilingualOptional,
    city: z.string().optional().default(''),
    featured: z.boolean().optional().default(false),
});
export const categoryInputSchema = z.object({
    name: bilingualRequired,
    slug: z.string().optional(),
    icon: z.string().optional().default('briefcase'),
    description: bilingualOptional,
    order: z.coerce.number().int().optional().default(0),
});
export const articleInputSchema = z.object({
    title: bilingualRequired,
    slug: z.string().optional(),
    excerpt: bilingualOptional,
    content: bilingualRequired,
    coverImage: z.string().optional().default(''),
    category: z.string().nullable().optional(),
    tags: z.array(z.string()).optional().default([]),
    authorName: z.string().optional().default('Rédaction Postily'),
    status: z.enum(['draft', 'published']).optional().default('published'),
    featured: z.boolean().optional().default(false),
    publishedAt: z.coerce.date().optional(),
});
function isValidPublicUrl(value) {
    if (!value)
        return true;
    if (/^\/(?!\/)/.test(value))
        return true; // internal path, never protocol-relative
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    }
    catch {
        return false;
    }
}
const campaignUrl = z
    .string()
    .trim()
    .max(2048)
    .refine(isValidPublicUrl, 'URL invalide (utilisez http(s):// ou un chemin interne /...)');
const campaignStartDate = z.preprocess((value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
        return new Date(`${value.trim()}T00:00:00.000Z`);
    }
    return value;
}, z.coerce.date({ invalid_type_error: 'Date de début invalide' }));
const campaignEndDate = z.preprocess((value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
        return new Date(`${value.trim()}T23:59:59.999Z`);
    }
    return value;
}, z.coerce.date({ invalid_type_error: 'Date de fin invalide' }));
export const campaignInputSchema = z
    .object({
    name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères').max(160),
    type: z.enum(['direct', 'adsense', 'adsterra']),
    slotId: z.enum(CAMPAIGN_SLOTS),
    websiteUrl: campaignUrl.optional().default(''),
    imageUrl: campaignUrl.optional().default(''),
    htmlCode: z.string().max(20000).optional().default(''),
    adsenseAdUnitId: z
        .string()
        .trim()
        .max(32)
        .refine((value) => value === '' || /^\d{6,}$/.test(value), {
        message: 'L’ID d’unité AdSense doit contenir uniquement des chiffres (6 minimum)',
    })
        .optional()
        .default(''),
    adsensePublisherId: z.string().trim().max(64).optional().default(''),
    adsterraCode: z.string().trim().max(20000).optional().default(''),
    targetUrl: campaignUrl.optional().default(''),
    startDate: campaignStartDate,
    endDate: campaignEndDate,
    priority: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(['scheduled', 'active', 'paused', 'expired', 'archived']).optional(),
    advertiserName: z.string().trim().max(120).optional().default(''),
})
    .superRefine((value, ctx) => {
    if (value.endDate.getTime() <= value.startDate.getTime()) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['endDate'],
            message: 'La date de fin doit être postérieure à la date de début',
        });
    }
    if (value.type === 'direct') {
        if (!value.targetUrl) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['targetUrl'], message: 'URL de destination requise' });
        }
        if (!value.imageUrl && !value.htmlCode.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['imageUrl'],
                message: 'Fournissez une URL de bannière ou un code HTML',
            });
        }
        if (containsForbiddenHtml(value.htmlCode)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['htmlCode'],
                message: 'HTML interdit : scripts, événements, iframes et URL exécutables ne sont pas autorisés',
            });
        }
        if (value.adsenseAdUnitId) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsenseAdUnitId'],
                message: 'Un ID AdSense ne peut pas être utilisé dans une campagne directe',
            });
        }
    }
    else if (value.type === 'adsense') {
        if (!/^\d{6,}$/.test(value.adsenseAdUnitId)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsenseAdUnitId'],
                message: 'Un ID d’unité AdSense valide est requis',
            });
        }
        if (value.adsensePublisherId && !normalizePublisherId(value.adsensePublisherId)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsensePublisherId'],
                message: 'ID éditeur AdSense invalide',
            });
        }
        if (value.htmlCode.trim() || value.imageUrl || value.targetUrl) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['htmlCode'],
                message: 'Une campagne AdSense ne doit contenir ni HTML, ni image, ni URL de destination',
            });
        }
        if (ADSENSE_DISALLOWED_SLOTS.has(value.slotId)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['slotId'],
                message: 'Google AdSense n’est pas autorisé dans cet emplacement',
            });
        }
        if (value.adsterraCode.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsterraCode'],
                message: 'Le code Adsterra ne peut pas être utilisé dans une campagne AdSense',
            });
        }
    }
    else {
        if (!value.adsterraCode.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsterraCode'],
                message: 'Le code Adsterra est requis',
            });
        }
        if (value.htmlCode.trim() || value.imageUrl || value.targetUrl || value.adsenseAdUnitId) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['adsterraCode'],
                message: 'Une campagne Adsterra ne doit contenir ni HTML direct, ni image, ni URL, ni ID AdSense',
            });
        }
    }
});
export const campaignStatusSchema = z.object({
    action: z.enum(['activate', 'pause', 'archive']),
});
/** @deprecated Use campaignInputSchema. Kept for older internal callers. */
export const adInputSchema = campaignInputSchema;
export const subscriberInputSchema = z.object({
    email: z.string().email(),
    type: z.enum(['newsletter', 'job_alert']).default('newsletter'),
    frequency: z.enum(['daily', 'weekly']).default('daily'),
    language: z.enum(['ar', 'fr']).default('fr'),
    categories: z.array(z.string()).optional().default([]),
    cityRegions: z.array(z.string()).optional().default([]),
});
export const contactInputSchema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    subject: z.string().min(3).max(200),
    message: z.string().min(10).max(3000),
});
