// import mongoose from 'mongoose';
// import { env } from './config/env.js';
// import { createApp } from './app.js';
// import { startExpiryCron } from './services/expiry.service.js';

// async function bootstrap() {
//   try {
//     await mongoose.connect(env.MONGODB_URI);
//     console.log('[MongoDB] Connected successfully');

//     startExpiryCron();

//     const app = createApp();
//     app.listen(env.PORT, () => {
//       console.log(`[Server] Postily API listening on http://localhost:${env.PORT}`);
//     });
//   } catch (err) {
//     const message = err instanceof Error ? err.message : String(err);
//     console.error('[Server] Startup error:', err);
//     if (/whitelist|ReplicaSetNoPrimary|Could not connect to any servers/i.test(message)) {
//       console.error('[Server] MongoDB connection failed. Check:');
//       console.error('  1) MONGODB_URI in server/.env is correct');
//       console.error('  2) MongoDB Atlas Network Access allows your current IP (or 0.0.0.0/0 for dev)');
//       console.error('  3) If using local MongoDB, set MONGODB_URI=mongodb://127.0.0.1:27017/postily_ma');
//     }
//     process.exit(1);
//   }
// }

// bootstrap();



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
  } catch (err) {
    console.error('[Server] Startup error:', err);
    process.exit(1);
  }
}

bootstrap();
