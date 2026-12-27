import mongoose, { Schema, Document, Types } from 'mongoose';

export type PaymentRequestStatus = 'PENDING_REVIEW' | 'PAID' | 'REJECTED';

export interface IPaymentRequest extends Document {
  user: Types.ObjectId;
  fullName: string;
  accountEmail: string;
  amountMad: number;
  amountCents: number;
  bankReference: string;
  transferDate: Date;
  receipt?: { name: string; url: string; mimeType: string; size?: number };
  selectedAmountMad: number;
  status: PaymentRequestStatus;
  adminNote?: string;
  rejectionReason?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  walletTransactionId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentRequestSchema = new Schema<IPaymentRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fullName: { type: String, required: true, trim: true },
    accountEmail: { type: String, required: true, trim: true, lowercase: true },
    amountMad: { type: Number, required: true, min: 0.01 },
    amountCents: { type: Number, required: true, min: 1 },
    bankReference: { type: String, required: true, trim: true },
    transferDate: { type: Date, required: true },
    receipt: {
      name: { type: String },
      url: { type: String },
      mimeType: { type: String },
      size: { type: Number },
    },
    selectedAmountMad: { type: Number, required: true, min: 0.01 },
    status: { type: String, enum: ['PENDING_REVIEW', 'PAID', 'REJECTED'], default: 'PENDING_REVIEW', index: true },
    adminNote: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    reviewedAt: { type: Date },
    walletTransactionId: { type: Schema.Types.ObjectId, ref: 'WalletTransaction' },
  },
  { timestamps: true }
);

PaymentRequestSchema.index({ createdAt: -1 });
PaymentRequestSchema.index({ bankReference: 1 });

export const PaymentRequest = mongoose.model<IPaymentRequest>('PaymentRequest', PaymentRequestSchema);
