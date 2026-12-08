import mongoose, { Document } from 'mongoose';
export type AdSlotId = 'top-leaderboard' | 'sidebar-top' | 'sidebar-sticky' | 'in-feed' | 'article-p2' | 'article-p5' | 'below-infobox' | 'before-apply' | 'footer-banner' | 'mobile-sticky';
export interface IAd extends Document {
    slotId: AdSlotId;
    title: string;
    imageUrl?: string;
    htmlCode?: string;
    targetUrl?: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    status: 'active' | 'paused' | 'archived';
    impressions: number;
    clicks: number;
    advertiserName?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Ad: mongoose.Model<IAd, {}, {}, {}, mongoose.Document<unknown, {}, IAd, {}, {}> & IAd & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
