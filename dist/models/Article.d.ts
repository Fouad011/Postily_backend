import mongoose, { Document, Types } from 'mongoose';
import { BilingualText } from './Organization.js';
export interface IArticle extends Document {
    title: BilingualText;
    slug: string;
    excerpt: Partial<BilingualText>;
    content: BilingualText;
    coverImage?: string;
    category?: Types.ObjectId;
    tags: string[];
    authorName: string;
    status: 'draft' | 'published';
    views: number;
    featured: boolean;
    publishedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Article: mongoose.Model<IArticle, {}, {}, {}, mongoose.Document<unknown, {}, IArticle, {}, {}> & IArticle & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
