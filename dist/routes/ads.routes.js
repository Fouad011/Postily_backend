import { Router } from 'express';
import { createHmac } from 'crypto';
import { isValidObjectId, Types } from 'mongoose';
import { Ad, AdEvent } from '../models/index.js';
import { env } from '../config/env.js';
import { getConfiguredPublisherId, normalizePublisherId } from '../services/adsense.service.js';
import { ADSENSE_DISALLOWED_SLOTS, CAMPAIGN_SLOTS, computeStatus, getAdUnitId, sanitizeCustomHtml, } from '../services/campaign.service.js';
import { AppError } from '../middleware/errorHandler.js';
const router = Router();
/** Tracking requires the visitor's explicit advertising consent. */
function hasAdConsent(req) {
    return req.get('x-ad-consent') === 'accepted';
}
function safePublicUrl(value) {
    if (!value)
        return '';
    const trimmed = value.trim();
    if (/^\/(?!\/)/.test(trimmed))
        return trimmed;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : '';
    }
    catch {
        return '';
    }
}
/** Hashed IP (rotates daily) — used only for duplicate suppression, never stored raw. */
function visitorHash(req) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    return createHmac('sha256', env.JWT_SECRET).update(`${ip}|${day}`).digest('hex');
}
function toPublicAd(doc) {
    const isDirect = doc.type === 'direct';
    const isAdSense = doc.type === 'adsense';
    const isAdsterra = doc.type === 'adsterra';
    const publisherId = isAdSense
        ? normalizePublisherId(doc.adsensePublisherId) || getConfiguredPublisherId() || ''
        : '';
    return {
        _id: String(doc._id),
        title: doc.title,
        type: doc.type,
        slotId: doc.slotId,
        imageUrl: isDirect ? safePublicUrl(doc.imageUrl) : '',
        htmlCode: isDirect ? sanitizeCustomHtml(doc.htmlCode || '') : '',
        targetUrl: isDirect ? safePublicUrl(doc.targetUrl) : '',
        adsenseAdUnitId: isAdSense ? getAdUnitId(doc) : '',
        adsensePublisherId: publisherId,
        adsterraCode: isAdsterra ? String(doc.adsterraCode || '').trim() : '',
        priority: doc.priority,
    };
}
// Public advertising configuration (exposes only non-secret publisher ID).
router.get('/config', (_req, res) => {
    const publisherId = getConfiguredPublisherId();
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({
        adsensePublisherId: publisherId,
        adsenseEnabled: Boolean(publisherId),
    });
});
// Public ad placement. Only properly configured, currently active campaigns are served.
router.get('/:slotId', async (req, res, next) => {
    try {
        const { slotId } = req.params;
        if (!CAMPAIGN_SLOTS.includes(slotId)) {
            throw new AppError('Emplacement publicitaire inconnu', 400);
        }
        const now = new Date();
        const publisherId = getConfiguredPublisherId();
        const candidates = await Ad.find({
            slotId,
            status: { $in: ['active', 'scheduled'] },
            startDate: { $lte: now },
            endDate: { $gt: now },
            type: { $in: ['direct', 'adsense', 'adsterra'] },
        })
            .sort({ priority: -1, createdAt: -1 })
            .limit(20)
            .lean();
        const eligible = candidates.filter((ad) => {
            if (computeStatus(ad, now) !== 'active')
                return false;
            if (ad.type === 'direct')
                return Boolean(safePublicUrl(ad.imageUrl) || (ad.htmlCode || '').trim());
            if (ad.type === 'adsterra')
                return Boolean((ad.adsterraCode || '').trim());
            if (ADSENSE_DISALLOWED_SLOTS.has(slotId))
                return false;
            const effectivePubId = normalizePublisherId(ad.adsensePublisherId) || publisherId;
            return Boolean(effectivePubId && /^\d{6,}$/.test(getAdUnitId(ad)));
        });
        let selected = null;
        if (eligible.length > 0) {
            const totalWeight = eligible.reduce((sum, ad) => sum + (ad.priority || 1), 0);
            let roll = Math.random() * totalWeight;
            for (const ad of eligible) {
                roll -= ad.priority || 1;
                if (roll <= 0) {
                    selected = ad;
                    break;
                }
            }
            selected ||= eligible[0];
        }
        res.setHeader('Cache-Control', 'no-store');
        res.json({
            ad: selected ? toPublicAd(selected) : null,
            adsensePublisherId: publisherId,
            adsenseEnabled: Boolean(publisherId),
        });
    }
    catch (err) {
        next(err);
    }
});
async function trackEvent(type, req, res, next) {
    try {
        if (!hasAdConsent(req)) {
            throw new AppError('Consentement publicitaire requis', 403);
        }
        if (!isValidObjectId(req.params.id)) {
            throw new AppError('Identifiant de campagne invalide', 400);
        }
        const campaign = await Ad.findById(req.params.id).lean();
        // Only locally measurable campaigns (direct/adsterra). AdSense stats come from Google API.
        if (!campaign || !['direct', 'adsterra'].includes(String(campaign.type)) || computeStatus(campaign) !== 'active') {
            throw new AppError('Campagne non disponible', 404);
        }
        const ipHash = visitorHash(req);
        const windowMs = type === 'impression' ? 5 * 60 * 1000 : 3_000;
        const since = new Date(Date.now() - windowMs);
        const duplicate = await AdEvent.findOne({
            campaignId: campaign._id,
            type,
            ipHash,
            createdAt: { $gte: since },
        })
            .select('_id')
            .lean();
        if (duplicate) {
            res.status(204).end();
            return;
        }
        await AdEvent.create({
            campaignId: new Types.ObjectId(String(campaign._id)),
            type,
            ipHash,
        });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
}
/** Records one legitimate, consented impression per campaign per visitor window. */
router.post('/:id/impression', (req, res, next) => {
    void trackEvent('impression', req, res, next);
});
/** Records one legitimate, consented click per campaign per visitor window. */
router.post('/:id/click', (req, res, next) => {
    void trackEvent('click', req, res, next);
});
export default router;
