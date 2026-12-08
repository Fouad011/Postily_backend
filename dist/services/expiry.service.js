import cron from 'node-cron';
import { Announcement } from '../models/index.js';
export async function expirePastDeadlines() {
    const now = new Date();
    const result = await Announcement.updateMany({
        status: 'published',
        deadlineDate: { $lt: now },
    }, {
        $set: { status: 'expired' },
    });
    return result.modifiedCount ?? 0;
}
export function startExpiryCron() {
    // Run once on startup and then every hour
    expirePastDeadlines()
        .then((count) => {
        if (count > 0)
            console.log(`[Expiry] Marked ${count} announcements as expired.`);
    })
        .catch((err) => console.error('[Expiry] Initial run failed:', err));
    cron.schedule('0 * * * *', async () => {
        try {
            const count = await expirePastDeadlines();
            if (count > 0)
                console.log(`[Expiry] Marked ${count} announcements as expired.`);
        }
        catch (err) {
            console.error('[Expiry] Cron run failed:', err);
        }
    });
}
