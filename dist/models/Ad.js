import mongoose, { Schema } from 'mongoose';
const SLOT_VALUES = [
    'top-leaderboard',
    'header',
    'sidebar-top',
    'sidebar-sticky',
    'in-feed',
    'article-p2',
    'article-p5',
    'below-infobox',
    'before-apply',
    'footer-banner',
    'bottom-banner',
    'mobile-sticky',
];
const AdSchema = new Schema({
    slotId: { type: String, enum: SLOT_VALUES, required: true },
    type: { type: String, enum: ['direct', 'adsense', 'adsterra'], required: true, default: 'direct' },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    websiteUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    htmlCode: { type: String, default: '' },
    adsensePublisherId: { type: String, trim: true, default: '' },
    adsenseAdUnitId: { type: String, trim: true, default: '' },
    adsenseSlotId: { type: String, trim: true, default: '' },
    adsterraCode: { type: String, trim: true, default: '' },
    targetUrl: { type: String, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    priority: { type: Number, default: 10, min: 1, max: 100 },
    status: {
        type: String,
        enum: ['scheduled', 'active', 'paused', 'expired', 'archived'],
        default: 'scheduled',
    },
    advertiserName: { type: String, default: '' },
    createdBy: { type: String, default: '' },
}, { timestamps: true });
AdSchema.pre('validate', function () {
    // Backwards compatibility with documents created with the old field name.
    if (!this.adsenseAdUnitId && this.adsenseSlotId)
        this.adsenseAdUnitId = this.adsenseSlotId;
    if (!this.adsenseSlotId && this.adsenseAdUnitId)
        this.adsenseSlotId = this.adsenseAdUnitId;
});
AdSchema.index({ slotId: 1, status: 1, startDate: 1, endDate: 1, priority: -1 });
export const Ad = mongoose.model('Ad', AdSchema);
