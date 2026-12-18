import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { startExpiryCron } from './services/expiry.service.js';
async function bootstrap() {
    try {
        await mongoose.connect(env.MONGODB_URI);
        console.log('[MongoDB] Connected successfully');
        startExpiryCron();
        const app = createApp();
        app.listen(env.PORT, '0.0.0.0', () => {
            console.log(`[Server] Postily API listening on port ${env.PORT}`);
        });
    }
    catch (err) {
        console.error('[Server] Startup error:', err);
        process.exit(1);
    }
}
bootstrap();
