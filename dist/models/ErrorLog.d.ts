import mongoose, { Document } from 'mongoose';
export interface IErrorLog extends Document {
    source: string;
    message: string;
    code?: string;
    status?: number;
    context?: string;
    createdAt: Date;
}
declare const _default: mongoose.Model<IErrorLog, {}, {}, {}, mongoose.Document<unknown, {}, IErrorLog, {}, {}> & IErrorLog & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
