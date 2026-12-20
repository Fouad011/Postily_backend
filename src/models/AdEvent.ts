import mongoose, { Schema, Document, Types } from 'mongoose';

export type AdEventType = 'impression' | 'click';

/**
 * Every direct-ad impression/click is persisted here. Statistics are derived
 * exclusively from these records — no counter is ever incremented artificially.
 */
export interface IAdEvent extends Document {
  campaignId: Types.ObjectId;
  type: AdEventType;
  /** HMAC of visitor IP + day. No raw personal data is stored. */
  ipHash: string;
  createdAt: Date;
}

const AdEventSchema = new Schema<IAdEvent>(
  {
    campaignId: { type: Schema.Types.ObjectId, ref: 'Ad', required: true, index: true },
    type: { type: String, enum: ['impression', 'click'], required: true },
    ipHash: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AdEventSchema.index({ campaignId: 1, type: 1, createdAt: -1 });
AdEventSchema.index({ ipHash: 1, campaignId: 1, type: 1, createdAt: -1 });

export const AdEvent = mongoose.model<IAdEvent>('AdEvent', AdEventSchema);
