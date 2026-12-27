import { Announcement, UserCv, JobApplication, AdminSetting } from '../models/index.js';
import { scoreCvAgainstOffer, generateApplicationEmail, deterministicFallback } from './ai.service.js';
import { getOrCreateSettings, getPricingCents } from './settings.service.js';

export async function findAndPrepareMatchesForUser(userId: string, options?: { limit?: number; autoPrepare?: boolean; mode?: 'semi_auto' | 'auto' }) {
  const settings = await getOrCreateSettings();
  const cv = await UserCv.findOne({ user: userId, isActive: true }).lean();
  if (!cv) return { matches: [], prepared: 0, reason: 'NO_CV' };

  const existing = await JobApplication.find({ user: userId }).select('announcement status').lean();
  const existingIds = new Set(existing.map((a) => String(a.announcement)));

  const now = new Date();
  const announcements = await Announcement.find({
    status: 'published',
    isActive: true,
    $or: [
      { deadlineDate: { $exists: false } },
      { deadlineDate: { $gte: now } },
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
    jobsAnalyzed++;
    if (jobsAnalyzed > maxJobsAnalyzed) {
      // stop analyzing further offers for this user, but still return what we have
      break;
    }
    if (existingIds.has(String(ann._id))) continue; // already applied

    const offer = {
      title: (ann as any).title?.fr || (ann as any).title?.ar || '',
      organization: ((ann as any).organization?.name?.fr || (ann as any).organization?.name?.ar || ''),
      location: ((ann as any).cityRegion?.cityName?.fr || (ann as any).cityRegion?.cityName?.ar || ''),
      description: (ann as any).description?.fr || (ann as any).description?.ar || '',
      requirements: (ann as any).requirements?.fr || (ann as any).requirements?.ar || '',
      diplomaLevel: (ann as any).diplomaLevel || '',
      type: (ann as any).type || '',
    };

    // Pre-filter: skip offers without a valid application email
    if (!ann.applicationEmail || ann.applicationEmail.trim().length === 0) continue;

    // Pre-filter: skip if user already applied for this exact announcement (existingIds already excludes)

    // Pre-filter: skip offers where deadline has passed (handled by DB query above, but extra safety)
    // if (ann.deadlineDate && ann.deadlineDate < now) continue;

    const match = scoreCvAgainstOffer(cv as any, offer);
    if (match.score < minMatchScore) {
      // still count as analyzed but skip
      continue;
    }

    // Additional keyword/must-have filter: ensure at least one requirement word appears in CV summary/skills
    // Simple: if offer requirements string contains words from cv professionalTitle or skills, keep.
    const reqWords = (offer.requirements || '').toLowerCase().split(/\s+/).filter((w: string) => w.length > 3);
    const cvText = (cv.professionalTitle || '').toLowerCase() + ' ' + (cv.skills || []).join(' ').toLowerCase();
    const hasKeyword = reqWords.some((w: string) => cvText.includes(w));
    if (reqWords.length > 0 && !hasKeyword) continue; // no matching keyword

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
            recipientEmail: ann.applicationEmail || '',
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
