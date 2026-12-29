import { Router } from 'express';
import { requireUserAuth } from '../middleware/userAuth.js';
import { buildGoogleAuthUrl, handleGoogleCallback, disconnectGmail } from '../services/gmail.service.js';
import { GmailConnection } from '../models/index.js';
import { env } from '../config/env.js';
const router = Router();
router.get('/connect', requireUserAuth, async (req, res, next) => {
    try {
        const { url } = buildGoogleAuthUrl(req.user.id);
        res.json({ url });
    }
    catch (err) {
        next(err);
    }
});
// Callback must be reachable by browser redirect from Google. We verify signed state to identify user.
router.get('/callback', async (req, res, next) => {
    try {
        const code = typeof req.query.code === 'string' ? req.query.code : '';
        const state = typeof req.query.state === 'string' ? req.query.state : '';
        if (!code || !state) {
            res.status(400).send('Missing code/state');
            return;
        }
        await handleGoogleCallback(code, state);
        const base = (env.APP_BASE_URL || env.CLIENT_URL.split(',')[0] || '').replace(/\/$/, '');
        res.redirect(`${base}/app?tab=agent&connected=1`);
    }
    catch (err) {
        const base = (env.APP_BASE_URL || env.CLIENT_URL.split(',')[0] || '').replace(/\/$/, '');
        const msg = encodeURIComponent(err?.message || 'gmail_oauth_failed');
        res.redirect(`${base}/app?tab=agent&error=${msg}`);
    }
});
router.get('/status', requireUserAuth, async (req, res, next) => {
    try {
        const conn = await GmailConnection.findOne({ user: req.user.id }).lean();
        res.json({
            connected: conn?.status === 'connected',
            status: conn?.status || 'disconnected',
            googleEmail: conn?.googleEmail || '',
            connectedAt: conn?.connectedAt || null,
            lastError: conn?.status === 'error' ? conn?.lastError || '' : '',
        });
    }
    catch (err) {
        next(err);
    }
});
router.post('/disconnect', requireUserAuth, async (req, res, next) => {
    try {
        await disconnectGmail(req.user.id);
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
export default router;
