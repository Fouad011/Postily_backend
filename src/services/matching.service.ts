import { Announcement, User, UserCv, JobApplication } from '../models/index.js';
import { scoreCvAgainstOffer, generateApplicationEmail, deterministicFallback } from './ai.service.js';
import { getOrCreateSettings, getPricingCents } from './settings.service.js';

function resolveApplicationEmail(ann: { applicationEmail?: string; officialLink?: string }): string {
  const direct = (ann.applicationEmail || '').trim();
  if (direct) return direct;
  const link = (ann.officialLink || '').trim();
  if (/^mailto:/i.test(link)) {
    return link.replace(/^mailto:/i, '').split('?')[0].trim();
  }
  return '';
}

export async function findAndPrepareMatchesForUser(userId: string, options?: { limit?: number; autoPrepare?: boolean; mode?: 'semi_auto' | 'auto' }) {
  const [settings, cv, user] = await Promise.all([
    getOrCreateSettings(),
    UserCv.findOne({ user: userId, isActive: true }).lean(),
    User.findById(userId).select('maxAgeWithoutDeadlineDays').lean(),
  ]);
  if (!cv) return { matches: [], prepared: 0, reason: 'NO_CV' };

  const existing = await JobApplication.find({ user: userId }).select('announcement status').lean();
  const existingIds = existing.map((a) => a.announcement);

  const now = new Date();
  const maxAgeDays = user?.maxAgeWithoutDeadlineDays === 90 ? 90 : 30;
  const minPublicationDate = new Date(now.getTime() - maxAgeDays * 24 * 60 * 60 * 1000);

  const announcements = await Announcement.find({
    status: 'published',
    isActive: true,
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
  const minMatchScore = settings.minMatchScore ?? 70;
  const maxJobsAnalyzed = settings.maxJobsAnalyzedPerUserPerDay ?? 50;
  const maxEmailsPerUser = settings.maxEmailsPerUserPerDay ?? 20;
  const results: any[] = [];
  let prepared = 0;
  let jobsAnalyzed = 0;
  const limit = options?.limit ?? 10;

  for (const ann of announcements) {
    const recipientEmail = resolveApplicationEmail(ann as any);
    if (!recipientEmail) continue;
    if (!ann.deadlineDate) {
      const pub = ann.publicationDate ? new Date(ann.publicationDate) : null;
      if (!pub || Number.isNaN(pub.getTime()) || pub < minPublicationDate) continue;
    }
    jobsAnalyzed++;
    if (jobsAnalyzed > maxJobsAnalyzed) {
      // stop analyzing further offers for this user, but still return what we have
      break;
    }

    const offer = {
      title: (ann as any).title?.fr || (ann as any).title?.ar || '',
      organization: ((ann as any).organization?.name?.fr || (ann as any).organization?.name?.ar || ''),
      location: ((ann as any).cityRegion?.cityName?.fr || (ann as any).cityRegion?.cityName?.ar || ''),
      description: (ann as any).description?.fr || (ann as any).description?.ar || '',
      requirements: (ann as any).requirements?.fr || (ann as any).requirements?.ar || '',
      diplomaLevel: (ann as any).diplomaLevel || '',
      type: (ann as any).type || '',
    };

    const match = scoreCvAgainstOffer(cv as any, offer);
    if (match.score < minMatchScore) {
      // still count as analyzed but skip
      continue;
    }

    let email = { subject: `Candidature - ${offer.title}`, body: '' };
    if (options?.autoPrepare) {
      if (match.score >= minMatchScore) {
        try {
          email = await generateApplicationEmail(cv as any, offer, 'fr');
        } catch {
          // if AI fails, still allow manual send later
        }
      } else {
        // score too low: deterministic fallback with {{SIGNATURE}} filled later
        email = deterministicFallback(offer, 'fr');
      }
    }

    const item = {
      announcementId: String((ann as any)._id),
      announcement: ann,
      score: match.score,
      reasons: match.reasons,
      missing: match.missing,
      suggestedEmail: email,
    };
    results.push(item);

    if (options?.autoPrepare && prepared < maxEmailsPerUser) {
      await JobApplication.updateOne(
        { user: userId, announcement: ann._id },
        {
          $setOnInsert: {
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
            cancellationFeeCents: pricing.cancellationFeeCents,
            preparedAt: new Date(),
          }
        },
        { upsert: true }
      );
      prepared++;
    }
    if (results.length >= limit) break;
  }

  return { matches: results, prepared, threshold: minMatchScore, jobsAnalyzed };
}
