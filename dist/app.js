import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import adsRoutes from './routes/ads.routes.js';
import subscribersRoutes from './routes/subscribers.routes.js';
import seoRoutes from './routes/seo.routes.js';
import adminRoutes from './routes/admin.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import userAuthRoutes from './routes/user.auth.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import adminSettingsRoutes from './routes/admin.settings.routes.js';
import adminPaymentsRoutes from './routes/admin.payments.routes.js';
import userCvRoutes from './routes/user.cv.routes.js';
import gmailRoutes from './routes/gmail.routes.js';
import userApplicationsRoutes from './routes/user.applications.routes.js';
import userNotificationsRoutes from './routes/user.notifications.routes.js';
import userFilesRoutes from './routes/user.files.routes.js';
import adminFilesRoutes from './routes/admin.files.routes.js';
import userAgentRoutes from './routes/user.agent.routes.js';
function buildAllowedOrigins() {
    const allowed = new Set();
    for (const raw of [env.CLIENT_URL, env.SITE_URL]) {
        for (const part of raw.split(',')) {
            const value = part.trim().replace(/\/$/, '');
            if (!value)
                continue;
            allowed.add(value);
            try {
                const url = new URL(value);
                const alt = new URL(value);
                alt.hostname = url.hostname.startsWith('www.')
                    ? url.hostname.slice(4)
                    : `www.${url.hostname}`;
                allowed.add(alt.origin);
            }
            catch {
                // ignore invalid URL
            }
        }
    }
    return allowed;
}
function isAllowedOrigin(origin, allowedOrigins) {
    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.has(normalized))
        return true;
    try {
        const url = new URL(normalized);
        const host = url.hostname.toLowerCase();
        // Allow the production domain and its subdomains (www, etc.)
        if (host === 'postily.ma' || host.endsWith('.postily.ma'))
            return true;
        // Allow localhost in development
        if (env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1'))
            return true;
    }
    catch {
        // ignore
    }
    return false;
}
export function createApp() {
    const app = express();
    app.set('trust proxy', 1);
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
    }));
    const allowedOrigins = buildAllowedOrigins();
    const corsOptions = {
        origin(origin, callback) {
            // Allow non-browser clients (no Origin header)
            if (!origin)
                return callback(null, true);
            if (isAllowedOrigin(origin, allowedOrigins))
                return callback(null, true);
            return callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Ad-Consent', 'X-Analytics-Consent', 'X-Session-Id'],
    };
    app.use(cors(corsOptions));
    app.options('*', cors(corsOptions));
    app.use(compression());
    app.use(express.json({ limit: '2mb' }));
    app.use(express.urlencoded({ extended: true, limit: '2mb' }));
    app.use(mongoSanitize());
    const apiLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 600,
        standardHeaders: true,
        legacyHeaders: false,
    });
    app.use('/api', apiLimiter);
    // Static uploaded PDFs & WebP images
    app.use('/uploads', express.static(UPLOADS_DIR, {
        maxAge: '30d',
        immutable: true,
    }));
    app.get('/api/health', (_req, res) => {
        res.json({ ok: true, timestamp: new Date().toISOString() });
    });
    app.use('/api/auth', authRoutes);
    app.use('/api/public', publicRoutes);
    app.use('/api/ads', adsRoutes);
    app.use('/api/subscribers', subscribersRoutes);
    app.use('/api/admin', adminRoutes);
    app.use('/api/admin/settings', adminSettingsRoutes);
    app.use('/api/admin/payments', adminPaymentsRoutes);
    app.use('/api/analytics', analyticsRoutes);
    // User-facing (job seeker) API
    app.use('/api/user/auth', userAuthRoutes);
    app.use('/api/user/wallet', walletRoutes);
    app.use('/api/user/cv', userCvRoutes);
    app.use('/api/user/gmail', gmailRoutes);
    app.use('/api/user/applications', userApplicationsRoutes);
    app.use('/api/user/notifications', userNotificationsRoutes);
    app.use('/api/user/files', userFilesRoutes);
    app.use('/api/user/agent', userAgentRoutes);
    app.use('/api/admin/files', adminFilesRoutes);
    app.use('/', seoRoutes);
    // Optionally serve built client in production
    const clientDist = path.resolve(process.cwd(), '../client/dist/client');
    app.use(express.static(clientDist, { index: false }));
    app.use(errorHandler);
    return app;
}
