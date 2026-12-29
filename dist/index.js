import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { startExpiryCron } from './services/expiry.service.js';
import { startAutonomousAgentCron } from './services/agentRunner.service.js';
async function connectWithRetry(maxAttempts = 30, delayMs = 10000) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
            return;
        }
        catch (err) {
            if (attempt === maxAttempts)
                throw err;
            console.warn(`[MongoDB] Connection attempt ${attempt}/${maxAttempts} failed: ${err?.message || err}. Retrying in ${delayMs / 1000}s...`);
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }
}
async function bootstrap() {
    try {
        await connectWithRetry();
        console.log('[MongoDB] Connected successfully');
        startExpiryCron();
        startAutonomousAgentCron();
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
