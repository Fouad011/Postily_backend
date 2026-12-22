import mongoose, { Document } from 'mongoose';
export type AnalyticsEventType = 'page_view' | 'announcement_view' | 'apply_click' | 'search' | 'article_view';
export interface IAnalyticsEvent extends Document {
    type: AnalyticsEventType;
    itemId?: string;
    itemType?: string;
    path: string;
    referrerHost?: string;
    device: 'mobile' | 'desktop' | 'tablet' | 'unknown';
    sessionHash: string;
    searchQuery?: string;
    searchResultsCount?: number;
    isBot: boolean;
    isAdmin: boolean;
    ts: Date;
    createdAt: Date;
}
export declare const AnalyticsEvent: mongoose.Model<IAnalyticsEvent, {}, {}, {}, mongoose.Document<unknown, {}, IAnalyticsEvent, {}, {}> & IAnalyticsEvent & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
