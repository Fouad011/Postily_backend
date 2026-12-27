import mongoose from 'mongoose';
import fs from 'fs';
import { Announcement, JobApplication, UserCv } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { getPricingCents } from './settings.service.js';
import { applyWalletTransaction } from './wallet.service.js';
import { sendApplicationEmail } from './gmail.service.js';
import { withMongoTransaction } from '../utils/mongoSession.js';

export async function prepareApplication(userId: string, announcementId: string, opts: { mode: 'semi_auto' | 'auto'; emailSubject: string; emailBody: string; matchScore?: number; matchReasons?: string[]; recipientEmail?: string }) {
  const [announcement, cv, pricing] = await Promise.all([
    Announcement.findById(announcementId).lean(),
    UserCv.findOne({ user: userId, isActive: true }).lean(),
    getPricingCents(),
  ]);
  if (!announcement) throw new AppError('Announcement not found', 404);
  if (!cv) throw new AppError('Veuillez d’abord créer ou importer votre CV', 400);
  if (!opts.emailSubject?.trim() || !opts.emailBody?.trim()) throw new AppError('Email subject/body required', 400);

  const existing = await JobApplication.findOne({ user: userId, announcement: announcementId });
  if (existing && ['SENT', 'SENDING', 'PREPARED'].includes(existing.status)) return existing;
  if (existing) {
    existing.status = 'PREPARED';
    existing.mode = opts.mode;
    existing.matchScore = opts.matchScore ?? existing.matchScore;
    existing.matchReasons = opts.matchReasons ?? existing.matchReasons;
    existing.emailSubject = opts.emailSubject;
    existing.emailBody = opts.emailBody;
    existing.recipientEmail = opts.recipientEmail || existing.recipientEmail;
    existing.cvId = cv._id as any;
    existing.applicationPriceCents = pricing.applicationPriceCents;
    existing.cancellationFeeCents = pricing.cancellationFeeCents;
    existing.preparedAt = new Date();
    existing.failureReason = '';
    existing.cancelReason = '';
    await existing.save();
    return existing;
  }

  return JobApplication.create({
    user: userId,
    announcement: announcementId,
    cvId: cv._id,
    status: 'PREPARED',
    mode: opts.mode,
    matchScore: opts.matchScore ?? 0,
    matchReasons: opts.matchReasons ?? [],
    emailSubject: opts.emailSubject,
    emailBody: opts.emailBody,
    recipientEmail: opts.recipientEmail || '',
    applicationPriceCents: pricing.applicationPriceCents,
    cancellationFeeCents: pricing.cancellationFeeCents,
    preparedAt: new Date(),
  });
}

export async function cancelPreparedApplication(userId: string, applicationId: string) {
  return withMongoTransaction(async (session) => {
    const app = await JobApplication.findOne({ _id: applicationId, user: userId }).session(session || null);
    if (!app) throw new AppError('Application not found', 404);
    if (app.status === 'SENDING' || app.status === 'SENT') {
      throw new AppError('Cancellation is not allowed after sending has started', 409);
    }
    if (app.status === 'IGNORED') return app;
    if (app.status !== 'DRAFT' && app.status !== 'PREPARED') {
      throw new AppError('Only draft or pending approval applications can be cancelled', 409);
    }

    app.status = 'CANCELLED';
    app.cancelReason = 'Cancelled by user before sending';
    app.chargedCancellationAt = new Date();
    await app.save({ session: session || undefined });

    await applyWalletTransaction({
      userId,
      amountCents: app.cancellationFeeCents,
      type: 'CANCELLATION_FEE',
      direction: 'debit',
      description: `Frais d'annulation de candidature`,
      applicationId: app._id,
      idempotencyKey: `CANCEL_FEE:${String(app._id)}`,
      metadata: { announcementId: String(app.announcement) },
    }, session);

    return app;
  });
}

export async function ignorePreparedApplication(userId: string, applicationId: string) {
  const app = await JobApplication.findOneAndUpdate(
    { _id: applicationId, user: userId, status: 'PREPARED' },
    { $set: { status: 'IGNORED', cancelReason: 'Ignored by user before sending' } },
    { new: true }
  );
  if (!app) {
    const existing = await JobApplication.findOne({ _id: applicationId, user: userId }).lean();
    if (!existing) throw new AppError('Application not found', 404);
    if (existing.status === 'IGNORED') return existing;
    throw new AppError('Only pending approval applications can be ignored', 409);
  }
  return app;
}

export async function restoreIgnoredApplication(userId: string, applicationId: string) {
  const app = await JobApplication.findOneAndUpdate(
    { _id: applicationId, user: userId, status: 'IGNORED' },
    { $set: { status: 'PREPARED', cancelReason: '' } },
    { new: true }
  );
  if (!app) {
    const existing = await JobApplication.findOne({ _id: applicationId, user: userId }).lean();
    if (!existing) throw new AppError('Application not found', 404);
    if (existing.status === 'PREPARED') return existing;
    throw new AppError('Only ignored applications can be restored', 409);
  }
  return app;
}

export async function sendPreparedApplication(userId: string, applicationId: string) {
  // atomic lock pending approval -> sending
  const locked = await JobApplication.findOneAndUpdate(
    { _id: applicationId, user: userId, status: 'PREPARED' },
    { $set: { status: 'SENDING', sendingStartedAt: new Date(), failureReason: '' } },
    { new: true }
  );
  if (!locked) {
    const existing = await JobApplication.findOne({ _id: applicationId, user: userId }).lean();
    if (!existing) throw new AppError('Application not found', 404);
    if (existing.status === 'SENT') return existing;
    if (existing.status === 'IGNORED') throw new AppError('Application was ignored', 409);
    if (existing.status === 'SENDING') throw new AppError('Application is already being sent', 409);
    throw new AppError('Application is not ready to send', 409);
  }

  try {
    const cv = await UserCv.findById(locked.cvId).lean();
    const pdf = (cv?.originalPdf as any);
    if (!pdf?.storagePath || !fs.existsSync(pdf.storagePath)) {
      throw new AppError('Original CV PDF is required before sending', 400);
    }
    // Determine recipient: use announcement official contact if present in future; for now require recipientEmail
    const recipient = locked.recipientEmail?.trim();
    if (!recipient) {
      throw new AppError('Recipient email is missing for this application', 400);
    }

    const attachment = {
      filename: pdf.name || 'cv.pdf',
      content: await fs.promises.readFile(pdf.storagePath),
      mimeType: pdf.mimeType || 'application/pdf',
    };

    const sendResult = await sendApplicationEmail({
      userId,
      to: recipient,
      subject: locked.emailSubject,
      bodyText: locked.emailBody,
      attachment,
    });

    // charge only on success
    await withMongoTransaction(async (session) => {
      const fresh = await JobApplication.findOne({ _id: locked._id, user: userId }).session(session || null);
      if (!fresh) throw new AppError('Application not found', 404);
      if (fresh.status === 'SENT') return fresh;
      if (fresh.status !== 'SENDING') throw new AppError('Invalid application state', 409);

      await applyWalletTransaction({
        userId,
        amountCents: fresh.applicationPriceCents,
        type: 'APPLICATION_DEBIT',
        direction: 'debit',
        description: `Frais d'envoi de candidature`,
        applicationId: fresh._id,
        idempotencyKey: `APP_SEND:${String(fresh._id)}`,
        metadata: { announcementId: String(fresh.announcement) },
      }, session);

      fresh.status = 'SENT';
      fresh.sentAt = new Date();
      fresh.gmailMessageId = sendResult.messageId;
      fresh.chargedApplicationAt = new Date();
      await fresh.save({ session: session || undefined });
      return fresh;
    });

    return await JobApplication.findById(locked._id).lean();
  } catch (err: any) {
    await JobApplication.updateOne(
      { _id: locked._id, status: 'SENDING' },
      { $set: { status: 'FAILED', failureReason: err?.message || 'Sending failed' } }
    );
    throw err;
  }
}
