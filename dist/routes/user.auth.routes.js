import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { validateBody } from '../middleware/errorHandler.js';
import { requireUserAuth } from '../middleware/userAuth.js';
import { userLoginSchema, userRegisterSchema, userProfileUpdateSchema, consentAcceptanceSchema } from '../validators/user.schemas.js';
import { grantRegistrationCreditIfNeeded } from '../services/wallet.service.js';
import { getOrCreateSettings } from '../services/settings.service.js';
import { fromCentimes } from '../utils/money.js';
import { CONSENT_TERMS_URL, CONSENT_PRIVACY_URL, CONSENT_VERSION, consentAcceptanceTimestamps, hasValidConsent } from '../config/consent.js';
import { SERVICE_NOTICE } from '../config/serviceNotice.js';
const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: 'Too many attempts, please try again later.' } });
async function getDynamicServiceNotice() {
    try {
        const settings = await getOrCreateSettings();
        return {
            enabled: settings.serviceNoticeEnabled ?? true,
            title: { fr: settings.serviceNoticeTitleFr || SERVICE_NOTICE.title.fr, ar: settings.serviceNoticeTitleAr || SERVICE_NOTICE.title.ar },
            message: { fr: settings.serviceNoticeMessageFr || SERVICE_NOTICE.message.fr, ar: settings.serviceNoticeMessageAr || SERVICE_NOTICE.message.ar },
            mode: 'development_test',
        };
    }
    catch {
        return { ...SERVICE_NOTICE, enabled: true };
    }
}
function signUserToken(userId) {
    return jwt.sign({ sub: userId, kind: 'user' }, env.USER_JWT_SECRET, { expiresIn: env.USER_JWT_EXPIRES_IN });
}
function publicUser(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        location: user.location || '',
        professionalTitle: user.professionalTitle || '',
        preferredLanguage: user.preferredLanguage || 'fr',
        agentMode: user.agentMode || 'semi_auto',
        autonomousEnabled: Boolean(user.autonomousEnabled),
        maxAutonomousApplicationsPerDay: user.maxAutonomousApplicationsPerDay ?? 5,
        minMatchScore: user.minMatchScore ?? 70,
        maxAgeWithoutDeadlineDays: user.maxAgeWithoutDeadlineDays === 90 ? 90 : 30,
        preferredOfferType: user.preferredOfferType || 'all',
        walletBalanceCents: user.walletBalanceCents ?? 0,
        walletBalanceMad: fromCentimes(user.walletBalanceCents ?? 0),
        consentRequired: !hasValidConsent(user),
        consentVersion: CONSENT_VERSION,
    };
}
router.get('/consent', (_req, res) => {
    res.json({ version: CONSENT_VERSION, termsUrl: CONSENT_TERMS_URL, privacyUrl: CONSENT_PRIVACY_URL });
});
router.get('/service-notice', async (_req, res) => {
    const serviceNotice = await getDynamicServiceNotice();
    res.json({ serviceNotice });
});
router.post('/register', limiter, validateBody(userRegisterSchema), async (req, res, next) => {
    try {
        const body = req.body;
        const existing = await User.findOne({ email: body.email.toLowerCase() }).lean();
        if (existing) {
            res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
            return;
        }
        const passwordHash = await bcrypt.hash(body.password, 12);
        const user = await User.create({
            name: body.name,
            email: body.email.toLowerCase(),
            passwordHash,
            phone: body.phone || '',
            location: body.location || '',
            professionalTitle: body.professionalTitle || '',
            preferredLanguage: body.preferredLanguage || 'fr',
            walletBalanceCents: 0,
            consent: consentAcceptanceTimestamps(),
            lastLoginAt: new Date(),
        });
        await grantRegistrationCreditIfNeeded(String(user._id));
        const fresh = await User.findById(user._id).lean();
        const token = signUserToken(String(user._id));
        const serviceNotice = await getDynamicServiceNotice();
        res.status(201).json({ token, user: publicUser(fresh), serviceNotice });
    }
    catch (err) {
        next(err);
    }
});
router.post('/login', limiter, validateBody(userLoginSchema), async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user || !user.active) {
            res.status(401).json({ error: 'Identifiants invalides' });
            return;
        }
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
            res.status(401).json({ error: 'Identifiants invalides' });
            return;
        }
        // Safety net: grant if legacy user missed credit
        if (!user.registrationCreditGrantedAt) {
            await grantRegistrationCreditIfNeeded(String(user._id));
        }
        user.lastLoginAt = new Date();
        await user.save();
        const fresh = await User.findById(user._id).lean();
        const token = signUserToken(String(user._id));
        const serviceNotice = await getDynamicServiceNotice();
        res.json({ token, user: publicUser(fresh), serviceNotice });
    }
    catch (err) {
        next(err);
    }
});
router.get('/me', requireUserAuth, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).lean();
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const serviceNotice = await getDynamicServiceNotice();
        res.json({ user: publicUser(user), serviceNotice });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/me', requireUserAuth, validateBody(userProfileUpdateSchema), async (req, res, next) => {
    try {
        const updates = req.body;
        const set = { ...updates };
        const mongoUpdate = { $set: set };
        if (updates.agentMode === 'paused' || updates.agentMode === 'semi_auto' || updates.autonomousEnabled === false) {
            set.autonomousEnabled = false;
            mongoUpdate.$unset = { autonomousConsentAt: 1 };
        }
        if (updates.agentMode === 'auto' || updates.autonomousEnabled === true) {
            set.autonomousEnabled = true;
            set.autonomousConsentAt = new Date();
            delete mongoUpdate.$unset;
        }
        const user = await User.findByIdAndUpdate(req.user.id, mongoUpdate, { new: true }).lean();
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ user: publicUser(user) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/consent', requireUserAuth, validateBody(consentAcceptanceSchema), async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(req.user.id, { $set: { consent: consentAcceptanceTimestamps() } }, { new: true }).lean();
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ user: publicUser(user) });
    }
    catch (err) {
        next(err);
    }
});
export default router;
