import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISubscriber extends Document {
  email: string;
  type: 'newsletter' | 'job_alert';
  frequency: 'daily' | 'weekly';
  language: 'ar' | 'fr';
  categories: Types.ObjectId[];
  cityRegions: Types.ObjectId[];
  active: boolean;
  unsubscribeToken: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriberSchema = new Schema<ISubscriber>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    type: { type: String, enum: ['newsletter', 'job_alert'], default: 'newsletter' },
    frequency: { type: String, enum: ['daily', 'weekly'], default: 'daily' },
    language: { type: String, enum: ['ar', 'fr'], default: 'fr' },
    categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    cityRegions: [{ type: Schema.Types.ObjectId, ref: 'CityRegion' }],
    active: { type: Boolean, default: true },
    unsubscribeToken: { type: String, required: true },
  },
  { timestamps: true }
);

SubscriberSchema.index({ email: 1, type: 1 }, { unique: true });
SubscriberSchema.index({ active: 1, frequency: 1 });

export const Subscriber = mongoose.model<ISubscriber>('Subscriber', SubscriberSchema);
