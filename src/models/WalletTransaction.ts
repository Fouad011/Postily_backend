import mongoose, { Schema, Document, Types } from 'mongoose';

export type WalletTransactionType =
  | 'FREE_CREDIT'
  | 'RECHARGE'
  | 'APPLICATION_DEBIT'
  | 'ANALYSIS_FEE'
  | 'CV_ANALYSIS_FEE'
  | 'REFUND'
  | 'ADMIN_ADJUSTMENT';

export type WalletTransactionStatus = 'completed' | 'pending' | 'failed';

export interface IWalletTransaction extends Document {
  user: Types.ObjectId;
  amountCents: number;
  type: WalletTransactionType;
  direction: 'credit' | 'debit';
  description: string;
  applicationId?: Types.ObjectId;
  paymentRequestId?: Types.ObjectId;
  balanceBeforeCents: number;
  balanceAfterCents: number;
  status: WalletTransactionStatus;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amountCents: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ['FREE_CREDIT', 'RECHARGE', 'APPLICATION_DEBIT', 'ANALYSIS_FEE', 'CV_ANALYSIS_FEE', 'REFUND', 'ADMIN_ADJUSTMENT'],
      required: true,
    },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    description: { type: String, required: true, trim: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'JobApplication' },
    paymentRequestId: { type: Schema.Types.ObjectId, ref: 'PaymentRequest' },
    balanceBeforeCents: { type: Number, required: true, min: 0 },
    balanceAfterCents: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
    idempotencyKey: { type: String, trim: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

WalletTransactionSchema.index({ user: 1, createdAt: -1 });
WalletTransactionSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
WalletTransactionSchema.index({ paymentRequestId: 1 });
WalletTransactionSchema.index({ applicationId: 1 });

export const WalletTransaction = mongoose.model<IWalletTransaction>('WalletTransaction', WalletTransactionSchema);
