import { Types } from 'mongoose';
import { Announcement, User, UserCv, JobApplication } from '../models/index.js';
import { scoreCvAgainstOffer, generateApplicationEmail, deterministicFallback } from './ai.service.js';
import { getOrCreateSettings, getPricingCents } from './settings.service.js';
import { applyWalletTransaction } from './wallet.service.js';
function resolveApplicationEmail(ann) {
    const direct = (ann.applicationEmail || '').trim();
    if (direct)
        return direct;
    const link = (ann.officialLink || '').trim();
    if (/^mailto:/i.test(link)) {
        return link.replace(/^mailto:/i, '').split('?')[0].trim();
    }
    return '';
}
export async function findAndPrepareMatchesForUser(userId, options) {
    const [settings, cv, user] = await Promise.all([
        getOrCreateSettings(),
        UserCv.findOne({ user: userId, isActive: true }).lean(),
        User.findById(userId).select('minMatchScore maxAgeWithoutDeadlineDays preferredOfferType').lean(),
    ]);
    if (!cv)
        return { matches: [], prepared: 0, reason: 'NO_CV' };
    const existing = await JobApplication.find({ user: userId }).select('announcement status').lean();
    const existingIds = existing.map((a) => a.announcement);
    const now = new Date();
    const maxAgeDays = user?.maxAgeWithoutDeadlineDays === 90 ? 90 : 30;
    const minPublicationDate = new Date(now.getTime() - maxAgeDays * 24 * 60 * 60 * 1000);
    const offerTypeFilter = user?.preferredOfferType === 'job' || user?.preferredOfferType === 'internship'
        ? { type: user.preferredOfferType }
        : {};
    const announcements = await Announcement.find({
        status: 'published',
        isActive: { $ne: false },
        ...offerTypeFilter,
        _id: { $nin: existingIds },
        $and: [
            {
                $or: [
                    { applicationEmail: { $exists: true, $nin: ['', null] } },
                    { officialLink: { $regex: /^mailto:[^?\s]+@[^?\s]+/i } },
                ],
            },
            {
                $or: [
                    { deadlineDate: { $gte: now } },
                    {
                        $and: [
                            { $or: [{ deadlineDate: { $exists: false } }, { deadlineDate: null }] },
                            { publicationDate: { $type: 'date', $gte: minPublicationDate } },
                        ],
                    },
                ],
            },
        ],
    })
        .populate('organization', 'name')
        .populate('cityRegion', 'cityName regionName')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();
    const pricing = await getPricingCents();
    const minMatchScore = user?.minMatchScore ?? 70;
    const maxJobsAnalyzed = settings.maxJobsAnalyzedPerUserPerDay ?? 50;
    const maxEmailsPerUser = settings.maxEmailsPerUserPerDay ?? 20;
    const results = [];
    let prepared = 0;
    let jobsAnalyzed = 0;
    const limit = options?.limit ?? 10;
    for (const ann of announcements) {
        const recipientEmail = resolveApplicationEmail(ann);
        if (!recipientEmail)
            continue;
        if (!ann.deadlineDate) {
            const pub = ann.publicationDate ? new Date(ann.publicationDate) : null;
            if (!pub || Number.isNaN(pub.getTime()) || pub < minPublicationDate)
                continue;
        }
        jobsAnalyzed++;
        if (jobsAnalyzed > maxJobsAnalyzed) {
            // stop analyzing further offers for this user, but still return what we have
            break;
        }
        const offer = {
            title: ann.title?.fr || ann.title?.ar || '',
            organization: (ann.organization?.name?.fr || ann.organization?.name?.ar || ''),
            location: (ann.cityRegion?.cityName?.fr || ann.cityRegion?.cityName?.ar || ''),
            description: ann.description?.fr || ann.description?.ar || '',
            requirements: ann.requirements?.fr || ann.requirements?.ar || '',
            diplomaLevel: ann.diplomaLevel || '',
            type: ann.type || '',
        };
        const match = scoreCvAgainstOffer(cv, offer);
        if (match.score < minMatchScore) {
            // still count as analyzed but skip
            continue;
        }
        let email = deterministicFallback(offer, 'fr');
        if (options?.autoPrepare) {
            try {
                email = await generateApplicationEmail(cv, offer, 'fr');
            }
            catch {
                email = deterministicFallback(offer, 'fr');
            }
        }
        const item = {
            announcementId: String(ann._id),
            announcement: ann,
            score: match.score,
            reasons: match.reasons,
            missing: match.missing,
            suggestedEmail: email,
        };
        if (options?.autoPrepare && prepared < maxEmailsPerUser) {
            const appId = new Types.ObjectId();
            const upsert = await JobApplication.updateOne({ user: userId, announcement: ann._id }, {
                $setOnInsert: {
                    _id: appId,
                    user: userId,
                    announcement: ann._id,
                    cvId: cv._id,
                    status: 'PREPARED',
                    mode: options.mode || 'semi_auto',
                    matchScore: match.score,
                    matchReasons: match.reasons,
                    emailSubject: email.subject,
                    emailBody: email.body,
                    recipientEmail,
                    applicationPriceCents: pricing.applicationPriceCents,
                    analysisFeeCents: pricing.analysisFeeCents,
                    preparedAt: new Date(),
                }
            }, { upsert: true });
            if (upsert.upsertedCount > 0) {
                try {
                    if (pricing.analysisFeeCents > 0) {
                        await applyWalletTransaction({
                            userId,
                            amountCents: pricing.analysisFeeCents,
                            type: 'ANALYSIS_FEE',
                            direction: 'debit',
                            description: `Frais d'analyse de candidature`,
                            applicationId: appId,
                            idempotencyKey: `ANALYSIS_FEE:${String(appId)}`,
                            metadata: { announcementId: String(ann._id) },
                        });
                    }
                    await JobApplication.updateOne({ _id: appId }, { $set: { chargedAnalysisAt: new Date() } });
                }
                catch {
                    await JobApplication.deleteOne({ _id: appId, status: 'PREPARED' });
                    break;
                }
                prepared++;
            }
        }
        results.push(item);
        if (results.length >= limit)
            break;
    }
    return { matches: results, prepared, threshold: minMatchScore, jobsAnalyzed };
}
