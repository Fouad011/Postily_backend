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
export function createApp() {
    const app = express();
    app.set('trust proxy', 1);
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
    }));
    app.use(cors({
        origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
        credentials: true,
    }));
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
    app.use('/', seoRoutes);
    // Optionally serve built client in production
    const clientDist = path.resolve(process.cwd(), '../client/dist/client');
    app.use(express.static(clientDist, { index: false }));
    app.use(errorHandler);
    return app;
}
