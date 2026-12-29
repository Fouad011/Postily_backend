import crypto from 'crypto';
const ALGO = 'aes-256-gcm';
function getKey() {
    const raw = process.env.TOKEN_ENCRYPTION_KEY || '';
    if (!raw) {
        throw new Error('TOKEN_ENCRYPTION_KEY is missing');
    }
    // Accept base64, hex, or plain utf8 (must resolve to 32 bytes)
    let key;
    if (/^[0-9a-fA-F]{64}$/.test(raw))
        key = Buffer.from(raw, 'hex');
    else {
        try {
            const b64 = Buffer.from(raw, 'base64');
            key = b64.length === 32 ? b64 : Buffer.from(raw, 'utf8');
        }
        catch {
            key = Buffer.from(raw, 'utf8');
        }
    }
    if (key.length !== 32) {
        throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes (hex/base64/raw-32-chars)');
    }
    return key;
}
export function encryptString(plain) {
    const key = getKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGO, key, iv);
    const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}
export function decryptString(payload) {
    const key = getKey();
    const [v, ivB64, tagB64, dataB64] = payload.split(':');
    if (v !== 'v1' || !ivB64 || !tagB64 || !dataB64) {
        throw new Error('Invalid encrypted payload');
    }
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
export function sha256(input) {
    return crypto.createHash('sha256').update(input).digest('hex');
}
