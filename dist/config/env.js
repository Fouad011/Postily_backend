import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const urlList = z.string().min(1).refine((value) => value.split(',').every((part) => {
    const s = part.trim();
    if (!s)
        return false;
    try {
        new URL(s);
        return true;
    }
    catch {
        return false;
    }
}), { message: 'Must be a valid URL or a comma-separated list of valid URLs' });
const envSchema = z.object({
    PORT: z.coerce.number().default(5000),
    NODE_ENV: z
        .enum(['development', 'production', 'test'])
        .default('development'),
    MONGODB_URI: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().default('7d'),
    CLIENT_URL: urlList.default('http://localhost:5173'),
    SITE_URL: urlList.default('https://postily.ma'),
    // Public AdSense publisher ID. Can be provided as pub-... or ca-pub-...
    ADSENSE_PUBLISHER_ID: z.string().default('ca-pub-5392479863494157'),
    // Optional: official AdSense Management API access. Never expose these client-side.
    ADSENSE_ACCESS_TOKEN: z.string().optional().default(''),
    ADSENSE_ACCOUNT_ID: z.string().optional().default(''),
    MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
    // User auth (separate secret optional; falls back to JWT_SECRET)
    USER_JWT_SECRET: z.string().min(32).optional(),
    USER_JWT_EXPIRES_IN: z.string().default('30d'),
    // Encryption for OAuth tokens / sensitive secrets at rest (32 bytes)
    TOKEN_ENCRYPTION_KEY: z.string().optional().default(''),
    // Google OAuth (Gmail send)
    GOOGLE_CLIENT_ID: z.string().optional().default(''),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
    GOOGLE_REDIRECT_URI: z.string().optional().default(''),
    GOOGLE_OAUTH_SCOPES: z.string().optional().default('https://www.googleapis.com/auth/gmail.send'),
    // AI provider (server-only secrets; AdminSetting stores provider + model)
    AI_PROVIDER: z.enum(['openai', 'groq', 'gemini']).default('openai'),
    AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(20000),
    OPENAI_API_KEY: z.string().optional().default(''),
    OPENAI_MODEL: z.string().optional().default('gpt-4o-mini'),
    GROQ_API_KEY: z.string().optional().default(''),
    GROQ_MODEL: z.string().optional().default('llama-3.1-8b-instant'),
    GEMINI_API_KEY: z.string().optional().default(''),
    GEMINI_MODEL: z.string().optional().default('gemini-3.5-flash-lite'),
    // Wallet / pricing defaults (MAD) - DB AdminSetting is source of truth; these seed defaults only
    DEFAULT_FREE_BALANCE_MAD: z.coerce.number().nonnegative().default(10),
    DEFAULT_APPLICATION_PRICE_MAD: z.coerce.number().nonnegative().default(0.10),
    DEFAULT_ANALYSIS_FEE_MAD: z.coerce.number().nonnegative().default(0.20),
    DEFAULT_CV_ANALYSIS_FEE_MAD: z.coerce.number().nonnegative().default(0.10),
    // Agent limit defaults - DB AdminSetting is source of truth
    DEFAULT_MIN_MATCH_SCORE: z.coerce.number().min(0).max(100).default(70),
    DEFAULT_MAX_JOBS_ANALYZED_PER_USER_PER_DAY: z.coerce.number().int().min(1).max(1000).default(50),
    DEFAULT_MAX_EMAILS_PER_USER_PER_DAY: z.coerce.number().int().min(1).max(1000).default(20),
    // App behavior
    APP_BASE_URL: z.string().optional().default(''),
    ENABLE_AUTONOMOUS_AGENT_CRON: z.coerce.boolean().default(false),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}
export const env = {
    ...parsed.data,
    USER_JWT_SECRET: parsed.data.USER_JWT_SECRET || parsed.data.JWT_SECRET,
};
