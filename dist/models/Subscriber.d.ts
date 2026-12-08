import mongoose, { Document, Types } from 'mongoose';
export interface ISubscriber extends Document {
    email: string;
    type: 'newsletter' | 'job_alert';
    frequency: 'daily' | 'weekly';
    language: 'ar' | 'fr';
    categories: Types.ObjectId[];
    cityRegions: Types.ObjectId[];
    active: boolean;
    unsubscribeToken: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Subscriber: mongoose.Model<ISubscriber, {}, {}, {}, mongoose.Document<unknown, {}, ISubscriber, {}, {}> & ISubscriber & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
