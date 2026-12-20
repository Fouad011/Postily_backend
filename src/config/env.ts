// import dotenv from 'dotenv';
// import { z } from 'zod';

// dotenv.config();

// const envSchema = z.object({
//   PORT: z.coerce.number().default(5000),
//   NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
//   MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/postily_ma'),
//   JWT_SECRET: z.string().min(16).default('postily_dev_secret_change_in_production_2026'),
//   JWT_EXPIRES_IN: z.string().default('7d'),
//   CLIENT_URL: z.string().default('http://localhost:5173'),
//   SITE_URL: z.string().default('https://postily.ma'),
//   ADSENSE_PUBLISHER_ID: z.string().default('pub-0000000000000000'),
//   MAX_UPLOAD_MB: z.coerce.number().default(10),
// });

// const parsed = envSchema.safeParse(process.env);
// if (!parsed.success) {
//   console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
//   process.exit(1);
// }

// export const env = parsed.data;



import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const urlList = z.string().min(1).refine(
  (value) =>
    value.split(',').every((part) => {
      const s = part.trim();
      if (!s) return false;
      try {
        new URL(s);
        return true;
      } catch {
        return false;
      }
    }),
  { message: 'Must be a valid URL or a comma-separated list of valid URLs' }
);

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
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

export const env = parsed.data;
