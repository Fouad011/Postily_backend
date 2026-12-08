import mongoose, { Document } from 'mongoose';
import { BilingualText } from './Organization.js';
export interface ICategory extends Document {
    name: BilingualText;
    slug: string;
    icon?: string;
    description?: {
        ar?: string;
        fr?: string;
    };
    order: number;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Category: mongoose.Model<ICategory, {}, {}, {}, mongoose.Document<unknown, {}, ICategory, {}, {}> & ICategory & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
