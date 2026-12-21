import mongoose, { Document } from 'mongoose';
export type AdSlotId = 'top-leaderboard' | 'header' | 'sidebar-top' | 'sidebar-sticky' | 'in-feed' | 'article-p2' | 'article-p5' | 'below-infobox' | 'before-apply' | 'footer-banner' | 'bottom-banner' | 'mobile-sticky';
export type CampaignType = 'direct' | 'adsense' | 'adsterra';
export type CampaignStatus = 'scheduled' | 'active' | 'paused' | 'expired' | 'archived';
export interface IAd extends Document {
    slotId: AdSlotId;
    type: CampaignType;
    title: string;
    websiteUrl?: string;
    imageUrl?: string;
    htmlCode?: string;
    adsensePublisherId?: string;
    /** Canonical AdSense ad-unit ID (data-ad-slot). */
    adsenseAdUnitId?: string;
    /** Legacy field kept for documents created before the campaign type existed. */
    adsenseSlotId?: string;
    adsterraCode?: string;
    targetUrl?: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    status: CampaignStatus;
    advertiserName?: string;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Ad: mongoose.Model<IAd, {}, {}, {}, mongoose.Document<unknown, {}, IAd, {}, {}> & IAd & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
