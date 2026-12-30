import cron from 'node-cron';
import { User, GmailConnection, JobApplication, AdminSetting, UserCv } from '../models/index.js';
import { findAndPrepareMatchesForUser } from './matching.service.js';
import { sendPreparedApplication } from './application.service.js';
import { getOrCreateSettings } from './settings.service.js';
import { env } from '../config/env.js';
import { hasValidConsent } from '../config/consent.js';
import { AppError } from '../middleware/errorHandler.js';
const ACTIVE_RUNS = new Map();
export function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}
export function isAutonomousCronEnabled() {
    return env.ENABLE_AUTONOMOUS_AGENT_CRON === true;
}
export function dailyUsedStatuses() {
    return ['SENT', 'SENDING', 'TO_VERIFY'];
}
export async function countDailyUsed(userId) {
    return JobApplication.countDocuments({
        user: userId,
        status: { $in: dailyUsedStatuses() },
        $or: [
            { sentAt: { $gte: startOfToday() } },
            { sendingStartedAt: { $gte: startOfToday() } },
            { createdAt: { $gte: startOfToday() } },
        ],
    });
}
export function withUserAgentLock(userId, work) {
    const previous = ACTIVE_RUNS.get(userId) || Promise.resolve();
    const current = previous.then(work, work);
    const tracked = current.finally(() => {
        if (ACTIVE_RUNS.get(userId) === tracked)
            ACTIVE_RUNS.delete(userId);
    });
    ACTIVE_RUNS.set(userId, tracked);
    return tracked;
}
export async function getAgentOverview(userId) {
    const [user, gmail, settings, cv, apps] = await Promise.all([
        User.findById(userId).lean(),
        GmailConnection.findOne({ user: userId }).lean(),
        AdminSetting.findOne({ key: 'global' }).lean(),
        UserCv.findOne({ user: userId, isActive: true }).select('_id').lean(),
        JobApplication.find({ user: userId }).select('status sentAt sendingStartedAt createdAt').lean(),
    ]);
    if (!user)
        return null;
    const effectiveSettings = settings || {
        freeBalanceMad: env.DEFAULT_FREE_BALANCE_MAD,
        applicationPriceMad: env.DEFAULT_APPLICATION_PRICE_MAD,
        analysisFeeMad: env.DEFAULT_ANALYSIS_FEE_MAD,
        cvAnalysisFeeMad: env.DEFAULT_CV_ANALYSIS_FEE_MAD,
        maxAutonomousApplicationsPerDay: 5,
        autonomousEnabledGlobal: false,
    };
    const gmailConnected = gmail?.status === 'connected';
    const todayStart = startOfToday();
    const mode = user.agentMode || 'paused';
    const autonomousEnabled = Boolean(user.autonomousEnabled && user.autonomousConsentAt);
    const dailyLimit = user.maxAutonomousApplicationsPerDay ?? 5;
    const usedStatuses = new Set(dailyUsedStatuses());
    const isToday = (a) => Boolean((a.sentAt || a.sendingStartedAt || a.createdAt) && (a.sentAt || a.sendingStartedAt || a.createdAt) >= todayStart);
    const sentToday = apps.filter((a) => a.status === 'SENT' && a.sentAt && a.sentAt >= todayStart).length;
    const usedToday = apps.filter((a) => usedStatuses.has(a.status) && isToday(a)).length;
    const totalSent = apps.filter((a) => a.status === 'SENT').length;
    const pendingCount = apps.filter((a) => a.status === 'PREPARED').length;
    const failedCount = apps.filter((a) => a.status === 'FAILED').length;
    let status = 'inactif';
    if (gmailConnected) {
        if (mode === 'paused')
            status = 'en_pause';
        else if (mode === 'auto' && (!autonomousEnabled || !effectiveSettings.autonomousEnabledGlobal))
            status = 'en_pause';
        else
            status = 'actif';
    }
    return {
        status,
        mode,
        autonomousEnabled,
        autonomousConsentAt: user.autonomousConsentAt || null,
        globalAutonomousEnabled: Boolean(effectiveSettings.autonomousEnabledGlobal),
        dailyLimit,
        dailyRemaining: Math.max(0, dailyLimit - usedToday),
        sentToday,
        usedToday,
        totalSent,
        pendingCount,
        failedCount,
        gmail: {
            connected: gmailConnected,
            status: gmail?.status || 'disconnected',
            googleEmail: gmail?.googleEmail || '',
            oauthConfigured: Boolean((process.env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID) &&
                (process.env.GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET) &&
                (process.env.GOOGLE_REDIRECT_URI || env.GOOGLE_REDIRECT_URI)),
            lastError: gmail?.status === 'error' ? gmail?.lastError || '' : '',
        },
        cvReady: Boolean(cv),
        pricing: {
            freeBalanceMad: effectiveSettings.freeBalanceMad,
            applicationPriceMad: effectiveSettings.applicationPriceMad,
            analysisFeeMad: effectiveSettings.analysisFeeMad,
            cvAnalysisFeeMad: effectiveSettings.cvAnalysisFeeMad ?? env.DEFAULT_CV_ANALYSIS_FEE_MAD,
        },
    };
}
export async function runSemiAutoForUser(userId, limit = 10) {
    return withUserAgentLock(userId, async () => {
        const user = await User.findById(userId).lean();
        if (!user)
            throw new Error('User not found');
        if (!hasValidConsent(user))
            throw new AppError('Consentement requis pour le traitement de votre CV par l’intelligence artificielle.', 403);
        if (user.agentMode !== 'semi_auto')
            throw new Error('Le mode semi-automatique n’est pas actif');
        const gmail = await GmailConnection.findOne({ user: userId, status: 'connected' }).lean();
        if (!gmail)
            throw new Error('Connectez votre Gmail avant d’activer l’agent');
        const result = await findAndPrepareMatchesForUser(userId, { autoPrepare: true, limit, mode: 'semi_auto' });
        return { prepared: result.prepared, matches: result.matches.length, threshold: result.threshold, reason: result.reason };
    });
}
export async function runAutonomousForUser(userId) {
    return withUserAgentLock(userId, async () => {
        const user = await User.findById(userId);
        if (!user)
            throw new Error('User not found');
        if (!hasValidConsent(user) || user.agentMode !== 'auto' || !user.autonomousEnabled || !user.autonomousConsentAt) {
            return { sent: 0, prepared: 0, remaining: 0, errors: [], reason: 'CONSENT_REQUIRED' };
        }
        const settings = await getOrCreateSettings();
        if (!settings.autonomousEnabledGlobal) {
            return { sent: 0, prepared: 0, remaining: 0, errors: [], reason: 'GLOBAL_DISABLED' };
        }
        const gmail = await GmailConnection.findOne({ user: user._id, status: 'connected' });
        if (!gmail)
            return { sent: 0, prepared: 0, remaining: 0, errors: [], reason: 'GMAIL_DISCONNECTED' };
        const maxPerDay = user.maxAutonomousApplicationsPerDay ?? 5;
        const usedToday = await countDailyUsed(user._id);
        let remaining = maxPerDay - usedToday;
        if (remaining <= 0)
            return { sent: 0, prepared: 0, remaining: 0, errors: [], reason: 'DAILY_LIMIT_REACHED' };
        const batchLimit = Math.min(remaining, settings.maxAutonomousApplicationsPerRun);
        let prepared = 0;
        try {
            const res = await findAndPrepareMatchesForUser(String(user._id), {
                autoPrepare: true,
                limit: batchLimit,
                mode: 'auto',
            });
            prepared = res.prepared;
        }
        catch (err) {
            return { sent: 0, prepared: 0, remaining, errors: [err instanceof Error ? err.message : 'Matching failed'] };
        }
        const consentAt = user.autonomousConsentAt;
        const queued = await JobApplication.find({
            user: user._id,
            status: 'PREPARED',
            mode: 'auto',
            createdAt: { $gte: consentAt },
        })
            .sort({ createdAt: 1 })
            .limit(batchLimit);
        let sent = 0;
        const errors = [];
        for (const app of queued) {
            if (remaining <= 0)
                break;
            const gmailStillConnected = await GmailConnection.findOne({ user: user._id, status: 'connected' }).select('_id').lean();
            if (!gmailStillConnected) {
                errors.push('Gmail déconnecté, envoi interrompu');
                break;
            }
            const usedNow = await countDailyUsed(user._id);
            if (usedNow >= maxPerDay)
                break;
            try {
                await sendPreparedApplication(String(user._id), String(app._id));
                sent++;
                remaining--;
            }
            catch (err) {
                const msg = err instanceof Error ? err.message : 'Sending failed';
                errors.push(msg);
                if (/Gmail|OAuth|reconnect/i.test(msg))
                    break;
            }
        }
        return { sent, prepared, remaining: Math.max(0, remaining), errors };
    });
}
export async function processAutonomousUsers() {
    if (!isAutonomousCronEnabled())
        return { processed: 0, sent: 0 };
    const settings = await AdminSetting.findOne({ key: 'global' }).lean();
    if (!settings || !settings.autonomousEnabledGlobal)
        return { processed: 0, sent: 0 };
    const users = await User.find({
        active: true,
        agentMode: 'auto',
        autonomousEnabled: true,
        autonomousConsentAt: { $ne: null },
    }).lean();
    let processed = 0;
    let sent = 0;
    for (const user of users) {
        if (!hasValidConsent(user))
            continue;
        const gmail = await GmailConnection.findOne({ user: user._id, status: 'connected' }).lean();
        if (!gmail)
            continue;
        processed++;
        try {
            const result = await runAutonomousForUser(String(user._id));
            sent += result.sent;
        }
        catch (err) {
            console.error('[Agent] autonomous run failed for', String(user._id), err instanceof Error ? err.name : 'unknown');
        }
    }
    return { processed, sent };
}
export function startAutonomousAgentCron() {
    if (!isAutonomousCronEnabled()) {
        console.log('[Agent] Autonomous cron disabled by config.');
        return;
    }
    cron.schedule('*/15 * * * *', async () => {
        try {
            const result = await processAutonomousUsers();
            if (result.sent > 0)
                console.log(`[Agent] Sent ${result.sent} autonomous applications.`);
        }
        catch (err) {
            console.error('[Agent] Cron failed:', err instanceof Error ? err.name : 'unknown');
        }
    });
}
