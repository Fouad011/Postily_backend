import mongoose, { Document, Types } from 'mongoose';
export interface IGmailConnection extends Document {
    user: Types.ObjectId;
    googleEmail: string;
    encryptedAccessToken?: string;
    encryptedRefreshToken?: string;
    accessTokenExpiresAt?: Date;
    scope: string;
    status: 'connected' | 'disconnected' | 'revoked' | 'error';
    lastError?: string;
    connectedAt?: Date;
    disconnectedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
export declare const GmailConnection: mongoose.Model<IGmailConnection, {}, {}, {}, mongoose.Document<unknown, {}, IGmailConnection, {}, {}> & IGmailConnection & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
