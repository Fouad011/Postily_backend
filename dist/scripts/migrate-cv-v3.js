import mongoose from 'mongoose';
import { UserCv } from '../models/index.js';
import { env } from '../config/env.js';
import { cvSourceHash } from '../services/cvProcessing.service.js';
async function main() {
    await mongoose.connect(env.MONGODB_URI);
    await UserCv.syncIndexes();
    const cvs = await UserCv.find({ isActive: true });
    let hashed = 0;
    let pending = 0;
    for (const cv of cvs) {
        const hash = cvSourceHash(cv);
        const update = { contentHash: hash };
        if (!cv.processingStatus || !['pending', 'processing', 'ready', 'failed'].includes(cv.processingStatus)) {
            update.processingStatus = 'pending';
        }
        if (!cv.aiProfileHash)
            update.aiProfileHash = '';
        if (!cv.processingError)
            update.processingError = '';
        if (cv.processingStatus !== 'ready' || cv.aiProfileHash !== hash)
            update.processingStatus = 'pending';
        if (cv.processingStatus === 'pending')
            pending++;
        if (cv.contentHash !== hash)
            hashed++;
        await UserCv.updateOne({ _id: cv._id }, { $set: update });
    }
    console.log(`[migrate:cv] active=${cvs.length} hashesUpdated=${hashed} pendingAnalysis=${pending}`);
}
main()
    .then(() => mongoose.disconnect())
    .catch((err) => {
    console.error('[migrate:cv] failed', err instanceof Error ? err.name : 'unknown');
    process.exit(1);
});
