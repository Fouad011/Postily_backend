import cron from 'node-cron';
import { Announcement } from '../models/index.js';
import { syncCampaignStatuses } from './campaign.service.js';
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
    // Ad campaigns are checked every minute so scheduled ads start and expired
    // ads stop close to their configured dates.
    syncCampaignStatuses()
        .then(() => console.log('[Campaigns] Initial schedule synchronisation done.'))
        .catch((err) => console.error('[Campaigns] Initial synchronisation failed:', err));
    cron.schedule('* * * * *', async () => {
        try {
            await syncCampaignStatuses();
        }
        catch (err) {
            console.error('[Campaigns] Schedule synchronisation failed:', err);
        }
    });
}
