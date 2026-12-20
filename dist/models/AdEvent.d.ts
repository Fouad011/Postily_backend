import mongoose, { Document, Types } from 'mongoose';
export type AdEventType = 'impression' | 'click';
/**
 * Every direct-ad impression/click is persisted here. Statistics are derived
 * exclusively from these records — no counter is ever incremented artificially.
 */
export interface IAdEvent extends Document {
    campaignId: Types.ObjectId;
    type: AdEventType;
    /** HMAC of visitor IP + day. No raw personal data is stored. */
    ipHash: string;
    createdAt: Date;
}
export declare const AdEvent: mongoose.Model<IAdEvent, {}, {}, {}, mongoose.Document<unknown, {}, IAdEvent, {}, {}> & IAdEvent & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
