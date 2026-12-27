import mongoose, { Schema, Document, Types } from 'mongoose';

export type JobApplicationStatus =
  | 'DRAFT'
  | 'MATCHED'
  | 'PREPARED'
  | 'SENDING'
  | 'SENT'
  | 'FAILED'
  | 'IGNORED'
  | 'CANCELLED'
  | 'TO_VERIFY'
  | 'INTERVIEW'
  | 'ACCEPTED'
  | 'REJECTED';
export type JobApplicationMode = 'semi_auto' | 'auto';

export interface IJobApplication extends Document {
  user: Types.ObjectId;
  announcement: Types.ObjectId;
  cvId?: Types.ObjectId;
  status: JobApplicationStatus;
  mode: JobApplicationMode;
  matchScore: number;
  matchReasons: string[];
  emailSubject: string;
  emailBody: string;
  recipientEmail?: string;
  gmailMessageId?: string;
  applicationPriceCents: number;
  cancellationFeeCents: number;
  chargedApplicationAt?: Date;
  chargedCancellationAt?: Date;
  cancelReason?: string;
  failureReason?: string;
  sentAt?: Date;
  preparedAt?: Date;
  sendingStartedAt?: Date;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const JobApplicationSchema = new Schema<IJobApplication>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    announcement: { type: Schema.Types.ObjectId, ref: 'Announcement', required: true, index: true },
    cvId: { type: Schema.Types.ObjectId, ref: 'UserCv' },
    status: {
      type: String,
      enum: ['DRAFT', 'MATCHED', 'PREPARED', 'SENDING', 'SENT', 'FAILED', 'IGNORED', 'CANCELLED', 'TO_VERIFY', 'INTERVIEW', 'ACCEPTED', 'REJECTED'],
      default: 'DRAFT',
      index: true,
    },
    mode: { type: String, enum: ['semi_auto', 'auto'], required: true },
    matchScore: { type: Number, default: 0, min: 0, max: 100 },
    matchReasons: { type: [String], default: [] },
    emailSubject: { type: String, default: '' },
    emailBody: { type: String, default: '' },
    recipientEmail: { type: String, default: '' },
    gmailMessageId: { type: String, default: '' },
    applicationPriceCents: { type: Number, required: true, min: 0 },
    cancellationFeeCents: { type: Number, required: true, min: 0 },
    chargedApplicationAt: { type: Date },
    chargedCancellationAt: { type: Date },
    cancelReason: { type: String, default: '' },
    failureReason: { type: String, default: '' },
    sentAt: { type: Date },
    preparedAt: { type: Date },
    sendingStartedAt: { type: Date },
    idempotencyKey: { type: String, trim: true },
  },
  { timestamps: true }
);

JobApplicationSchema.index({ user: 1, announcement: 1 }, { unique: true });
JobApplicationSchema.index({ user: 1, createdAt: -1 });
JobApplicationSchema.index({ status: 1, updatedAt: -1 });

export const JobApplication = mongoose.model<IJobApplication>('JobApplication', JobApplicationSchema);
