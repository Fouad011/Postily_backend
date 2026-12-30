import mongoose, { Document, Types } from 'mongoose';
export type WalletTransactionType = 'FREE_CREDIT' | 'RECHARGE' | 'APPLICATION_DEBIT' | 'ANALYSIS_FEE' | 'CV_ANALYSIS_FEE' | 'REFUND' | 'ADMIN_ADJUSTMENT';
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
export declare const WalletTransaction: mongoose.Model<IWalletTransaction, {}, {}, {}, mongoose.Document<unknown, {}, IWalletTransaction, {}, {}> & IWalletTransaction & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
