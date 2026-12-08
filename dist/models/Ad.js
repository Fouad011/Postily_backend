import mongoose, { Schema } from 'mongoose';
const AdSchema = new Schema({
    slotId: {
        type: String,
        enum: [
            'top-leaderboard',
            'sidebar-top',
            'sidebar-sticky',
            'in-feed',
            'article-p2',
            'article-p5',
            'below-infobox',
            'before-apply',
            'footer-banner',
            'mobile-sticky',
        ],
        required: true,
    },
    title: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: '' },
    htmlCode: { type: String, default: '' },
    targetUrl: { type: String, default: '' },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: { type: Date, required: true },
    priority: { type: Number, default: 1, min: 1, max: 100 },
    status: { type: String, enum: ['active', 'paused', 'archived'], default: 'active' },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    advertiserName: { type: String, default: '' },
}, { timestamps: true });
AdSchema.index({ slotId: 1, status: 1, startDate: 1, endDate: 1, priority: -1 });
export const Ad = mongoose.model('Ad', AdSchema);
