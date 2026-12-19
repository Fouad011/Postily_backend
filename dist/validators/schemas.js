import { z } from 'zod';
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
export const adInputSchema = z.object({
    slotId: z.enum([
        'top-leaderboard',
        'sidebar-top',
        'sidebar-sticky',
        'in-feed',
        'article-p2',
        'article-p5',
        'below-infobox',
        'before-apply',
        'footer-banner',
        'mobile-sticky',
    ]),
    title: z.string().min(1),
    imageUrl: z.string().optional().default(''),
    htmlCode: z.string().optional().default(''),
    adsenseSlotId: z
        .string()
        .trim()
        .max(64)
        .refine((value) => value === '' || /^\d+$/.test(value), {
        message: 'AdSense unit ID must contain only digits',
    })
        .optional()
        .default(''),
    targetUrl: z.string().optional().default(''),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    priority: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(['active', 'paused', 'archived']).default('active'),
    advertiserName: z.string().optional().default(''),
});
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
