import mongoose, { Document, Types } from 'mongoose';
export type JobApplicationStatus = 'DRAFT' | 'MATCHED' | 'PREPARED' | 'SENDING' | 'SENT' | 'FAILED' | 'IGNORED' | 'CANCELLED' | 'TO_VERIFY' | 'INTERVIEW' | 'ACCEPTED' | 'REJECTED';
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
    analysisFeeCents: number;
    chargedApplicationAt?: Date;
    chargedAnalysisAt?: Date;
    cancelReason?: string;
    failureReason?: string;
    sentAt?: Date;
    preparedAt?: Date;
    sendingStartedAt?: Date;
    idempotencyKey?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const JobApplication: mongoose.Model<IJobApplication, {}, {}, {}, mongoose.Document<unknown, {}, IJobApplication, {}, {}> & IJobApplication & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
