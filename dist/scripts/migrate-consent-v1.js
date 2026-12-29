import 'dotenv/config';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { CONSENT_VERSION, hasValidConsent } from '../config/consent.js';
async function main() {
    await mongoose.connect(env.MONGODB_URI);
    await User.syncIndexes();
    const users = await User.find({}, { consent: 1 }).lean();
    const valid = users.filter((u) => hasValidConsent(u)).length;
    console.log(`[consent ${CONSENT_VERSION}] users=${users.length} valid=${valid} pending=${users.length - valid}`);
    console.log('Existing users without consent will be asked to accept on their next login; no consent is backfilled.');
    await mongoose.disconnect();
}
main().catch(async (err) => {
    console.error('[consent migration] failed:', err instanceof Error ? err.name : 'unknown');
    await mongoose.disconnect();
    process.exit(1);
});
