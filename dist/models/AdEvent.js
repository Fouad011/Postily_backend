import mongoose, { Schema } from 'mongoose';
const AdEventSchema = new Schema({
    campaignId: { type: Schema.Types.ObjectId, ref: 'Ad', required: true, index: true },
    type: { type: String, enum: ['impression', 'click'], required: true },
    ipHash: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
AdEventSchema.index({ campaignId: 1, type: 1, createdAt: -1 });
AdEventSchema.index({ ipHash: 1, campaignId: 1, type: 1, createdAt: -1 });
export const AdEvent = mongoose.model('AdEvent', AdEventSchema);
