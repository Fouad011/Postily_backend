import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { GmailConnection } from '../models/index.js';
import { encryptString, decryptString } from '../utils/crypto.js';
import { AppError } from '../middleware/errorHandler.js';
const baseScopes = (env.GOOGLE_OAUTH_SCOPES || 'https://www.googleapis.com/auth/gmail.send')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
const SCOPES = Array.from(new Set([...baseScopes, 'openid', 'email']));
function getOAuthClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || env.GOOGLE_REDIRECT_URI;
    if (!clientId || !clientSecret || !redirectUri) {
        throw new AppError('Google OAuth is not configured on server', 500);
    }
    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}
export function buildGoogleAuthUrl(userId) {
    const client = getOAuthClient();
    const state = jwt.sign({ sub: userId, kind: 'gmail_oauth' }, env.USER_JWT_SECRET, { expiresIn: '10m' });
    const url = client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: SCOPES,
        state,
        include_granted_scopes: true,
    });
    return { url, state };
}
export function verifyOauthState(state) {
    const payload = jwt.verify(state, env.USER_JWT_SECRET);
    if (payload.kind !== 'gmail_oauth' || !payload.sub)
        throw new AppError('Invalid OAuth state', 400);
    return { userId: payload.sub };
}
export async function handleGoogleCallback(code, state) {
    const { userId } = verifyOauthState(state);
    const client = getOAuthClient();
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);
    // gmail.send alone does not allow gmail.users.getProfile (insufficient scopes).
    // Read email from id_token or oauth2 userinfo (enabled by openid/email), and never fail the callback if unavailable.
    const existing = await GmailConnection.findOne({ user: userId });
    let googleEmail = '';
    if (tokens.id_token) {
        try {
            const parts = tokens.id_token.split('.');
            if (parts.length >= 2) {
                const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
                if (typeof claims?.email === 'string')
                    googleEmail = claims.email;
            }
        }
        catch { /* ignore */ }
    }
    if (!googleEmail) {
        try {
            const oauth2 = google.oauth2({ version: 'v2', auth: client });
            const info = await oauth2.userinfo.get();
            googleEmail = info.data.email || '';
        }
        catch { /* ignore */ }
    }
    if (!googleEmail) {
        try {
            const gmail = google.gmail({ version: 'v1', auth: client });
            const profile = await gmail.users.getProfile({ userId: 'me' });
            googleEmail = profile.data.emailAddress || '';
        }
        catch { /* ignore */ }
    }
    if (!googleEmail)
        googleEmail = existing?.googleEmail || '';
    const refreshToken = tokens.refresh_token || '';
    const accessToken = tokens.access_token || '';
    const expiry = tokens.expiry_date ? new Date(tokens.expiry_date) : undefined;
    // Google may not return refresh_token on subsequent consents; keep existing one.
    const finalRefresh = refreshToken || (existing?.encryptedRefreshToken ? decryptString(existing.encryptedRefreshToken) : '');
    if (!finalRefresh) {
        throw new AppError('No refresh token received from Google. Please reconnect and consent again.', 400);
    }
    const payload = {
        user: userId,
        googleEmail,
        encryptedAccessToken: accessToken ? encryptString(accessToken) : '',
        encryptedRefreshToken: encryptString(finalRefresh),
        accessTokenExpiresAt: expiry,
        scope: (tokens.scope || SCOPES.join(' ')),
        status: 'connected',
        lastError: '',
        connectedAt: new Date(),
        disconnectedAt: undefined,
    };
    const conn = await GmailConnection.findOneAndUpdate({ user: userId }, { $set: payload }, { upsert: true, new: true, setDefaultsOnInsert: true });
    return conn;
}
export async function getAuthorizedGmailClient(userId) {
    const conn = await GmailConnection.findOne({ user: userId });
    if (!conn || conn.status !== 'connected' || !conn.encryptedRefreshToken) {
        throw new AppError('Gmail not connected', 400);
    }
    const client = getOAuthClient();
    const refreshToken = decryptString(conn.encryptedRefreshToken);
    const accessToken = conn.encryptedAccessToken ? decryptString(conn.encryptedAccessToken) : undefined;
    client.setCredentials({
        refresh_token: refreshToken,
        access_token: accessToken,
        expiry_date: conn.accessTokenExpiresAt?.getTime(),
    });
    // refresh if expired/near expiry
    const now = Date.now();
    const exp = conn.accessTokenExpiresAt?.getTime() || 0;
    if (!accessToken || exp < now + 60_000) {
        try {
            const refreshed = await client.getAccessToken();
            const newToken = typeof refreshed === 'string' ? refreshed : refreshed?.token;
            if (newToken) {
                conn.encryptedAccessToken = encryptString(newToken);
                const creds = client.credentials;
                if (creds.expiry_date)
                    conn.accessTokenExpiresAt = new Date(creds.expiry_date);
                await conn.save();
            }
        }
        catch (err) {
            conn.status = 'error';
            conn.lastError = err?.message || 'Token refresh failed';
            await conn.save();
            throw new AppError('Gmail connection needs to be reconnected', 400);
        }
    }
    return { client, conn };
}
function toBase64Url(input) {
    const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
    return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function encodeHeader(value) {
    // RFC 2047 for non-ascii
    if (/^[\x20-\x7E]*$/.test(value))
        return value;
    return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}
export async function sendApplicationEmail(opts) {
    const { client } = await getAuthorizedGmailClient(opts.userId);
    const gmail = google.gmail({ version: 'v1', auth: client });
    const boundary = `postily_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const fromMe = 'me';
    const lines = [];
    lines.push(`From: ${fromMe}`);
    lines.push(`To: ${opts.to}`);
    lines.push(`Subject: ${encodeHeader(opts.subject)}`);
    lines.push('MIME-Version: 1.0');
    if (opts.attachment) {
        lines.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
        lines.push('');
        lines.push(`--${boundary}`);
        lines.push('Content-Type: text/plain; charset="UTF-8"');
        lines.push('Content-Transfer-Encoding: 8bit');
        lines.push('');
        lines.push(opts.bodyText);
        lines.push('');
        lines.push(`--${boundary}`);
        lines.push(`Content-Type: ${opts.attachment.mimeType}; name="${opts.attachment.filename.replace(/"/g, '')}"`);
        lines.push('Content-Transfer-Encoding: base64');
        lines.push(`Content-Disposition: attachment; filename="${opts.attachment.filename.replace(/"/g, '')}"`);
        lines.push('');
        lines.push(opts.attachment.content.toString('base64').match(/.{1,76}/g)?.join('\r\n') || '');
        lines.push(`--${boundary}--`);
    }
    else {
        lines.push('Content-Type: text/plain; charset="UTF-8"');
        lines.push('Content-Transfer-Encoding: 8bit');
        lines.push('');
        lines.push(opts.bodyText);
    }
    const raw = toBase64Url(lines.join('\r\n'));
    const res = await gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw },
    });
    return { messageId: res.data.id || '' };
}
export async function disconnectGmail(userId) {
    const conn = await GmailConnection.findOne({ user: userId });
    if (!conn)
        return { ok: true };
    // best-effort revoke
    try {
        if (conn.encryptedRefreshToken) {
            const client = getOAuthClient();
            const refreshToken = decryptString(conn.encryptedRefreshToken);
            await client.revokeToken(refreshToken);
        }
    }
    catch {
        // ignore revoke errors; still disconnect locally
    }
    conn.status = 'disconnected';
    conn.encryptedAccessToken = '';
    conn.encryptedRefreshToken = '';
    conn.accessTokenExpiresAt = undefined;
    conn.disconnectedAt = new Date();
    conn.lastError = '';
    await conn.save();
    return { ok: true };
}
