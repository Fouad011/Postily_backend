import mongoose, { Schema, Document } from 'mongoose';

export type AnalyticsEventType =
  | 'page_view'
  | 'announcement_view'
  | 'apply_click'
  | 'search'
  | 'article_view';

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

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    type: {
      type: String,
      enum: ['page_view', 'announcement_view', 'apply_click', 'search', 'article_view'],
      required: true,
      index: true,
    },
    itemId: { type: String, default: '' },
    itemType: { type: String, default: '' },
    path: { type: String, default: '' },
    referrerHost: { type: String, default: '' },
    device: { type: String, enum: ['mobile', 'desktop', 'tablet', 'unknown'], default: 'unknown' },
    sessionHash: { type: String, required: true, index: true },
    searchQuery: { type: String, default: '' },
    searchResultsCount: { type: Number },
    isBot: { type: Boolean, default: false, index: true },
    isAdmin: { type: Boolean, default: false, index: true },
    ts: { type: Date, default: Date.now, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AnalyticsEventSchema.index({ ts: -1, type: 1 });
AnalyticsEventSchema.index({ type: 1, itemId: 1, ts: -1 });
AnalyticsEventSchema.index({ type: 1, ts: -1, isBot: 1, isAdmin: 1 });

export const AnalyticsEvent = mongoose.model<IAnalyticsEvent>('AnalyticsEvent', AnalyticsEventSchema);
