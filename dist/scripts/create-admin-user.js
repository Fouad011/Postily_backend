import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AdminUser } from '../models/index.js';
// One-off, non-destructive account creation. Unlike seed.ts this never deletes
// or updates existing users/content: if the account already exists, nothing is changed.
const EMAIL = 'naima@postily.ma';
const INITIAL_PASSWORD = 'admin@123';
const NAME = 'Naima';
async function createAdminUser() {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    try {
        const existing = await AdminUser.findOne({ email: EMAIL }).lean();
        if (existing) {
            console.log(`[CreateAdmin] ${EMAIL} already exists - no changes made.`);
            return;
        }
        const passwordHash = await bcrypt.hash(INITIAL_PASSWORD, 12);
        await AdminUser.create({
            name: NAME,
            email: EMAIL,
            passwordHash,
            role: 'admin',
            active: true,
            mustChangePassword: true,
        });
        console.log(`[CreateAdmin] Created admin ${EMAIL} with a temporary password; password change is required on first login.`);
    }
    finally {
        await mongoose.disconnect();
    }
}
createAdminUser().catch((err) => {
    console.error('[CreateAdmin] Failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
});
