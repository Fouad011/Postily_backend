import mongoose, { Document, Types } from 'mongoose';
export interface INotification extends Document {
    user: Types.ObjectId;
    type: string;
    title: string;
    message: string;
    readAt?: Date;
    data?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Notification: mongoose.Model<INotification, {}, {}, {}, mongoose.Document<unknown, {}, INotification, {}, {}> & INotification & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
