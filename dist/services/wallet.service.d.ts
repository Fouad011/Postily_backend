import mongoose, { ClientSession, Types } from 'mongoose';
import { WalletTransactionType } from '../models/index.js';
type TxOpts = {
    userId: string | Types.ObjectId;
    amountCents: number;
    type: WalletTransactionType;
    direction: 'credit' | 'debit';
    description: string;
    applicationId?: string | Types.ObjectId;
    paymentRequestId?: string | Types.ObjectId;
    idempotencyKey?: string;
    metadata?: Record<string, unknown>;
    allowNegative?: boolean;
};
export declare function applyWalletTransaction(opts: TxOpts, session?: ClientSession): Promise<{
    transaction: mongoose.Document<unknown, {}, import("../models/WalletTransaction.js").IWalletTransaction, {}, {}> & import("../models/WalletTransaction.js").IWalletTransaction & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    };
    user: mongoose.Document<unknown, {}, import("../models/User.js").IUser, {}, {}> & import("../models/User.js").IUser & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    };
    alreadyApplied: boolean;
} | {
    transaction: (mongoose.FlattenMaps<import("../models/WalletTransaction.js").IWalletTransaction> & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    }) | null;
    user: (mongoose.FlattenMaps<import("../models/User.js").IUser> & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    }) | null;
    alreadyApplied: boolean;
}>;
export declare function grantRegistrationCreditIfNeeded(userId: string): Promise<{
    granted: boolean;
    user: import("../models/User.js").IUser & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    };
} | {
    granted: boolean;
    user: (mongoose.FlattenMaps<import("../models/User.js").IUser> & Required<{
        _id: Types.ObjectId;
    }> & {
        __v: number;
    }) | null;
}>;
export {};
