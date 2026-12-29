import mongoose, { Document, Types } from 'mongoose';
export type PaymentRequestStatus = 'PENDING_REVIEW' | 'PAID' | 'REJECTED';
export interface IPaymentRequest extends Document {
    user: Types.ObjectId;
    fullName: string;
    accountEmail: string;
    amountMad: number;
    amountCents: number;
    bankReference: string;
    transferDate: Date;
    receipt?: {
        name: string;
        url: string;
        mimeType: string;
        size?: number;
    };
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
export declare const PaymentRequest: mongoose.Model<IPaymentRequest, {}, {}, {}, mongoose.Document<unknown, {}, IPaymentRequest, {}, {}> & IPaymentRequest & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
