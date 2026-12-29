import mongoose, { Schema } from 'mongoose';
const PaymentRequestSchema = new Schema({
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
}, { timestamps: true });
PaymentRequestSchema.index({ createdAt: -1 });
PaymentRequestSchema.index({ bankReference: 1 });
export const PaymentRequest = mongoose.model('PaymentRequest', PaymentRequestSchema);
