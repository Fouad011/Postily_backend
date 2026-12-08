import mongoose, { Schema } from 'mongoose';
const SubscriberSchema = new Schema({
    email: { type: String, required: true, lowercase: true, trim: true },
    type: { type: String, enum: ['newsletter', 'job_alert'], default: 'newsletter' },
    frequency: { type: String, enum: ['daily', 'weekly'], default: 'daily' },
    language: { type: String, enum: ['ar', 'fr'], default: 'fr' },
    categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    cityRegions: [{ type: Schema.Types.ObjectId, ref: 'CityRegion' }],
    active: { type: Boolean, default: true },
    unsubscribeToken: { type: String, required: true },
}, { timestamps: true });
SubscriberSchema.index({ email: 1, type: 1 }, { unique: true });
SubscriberSchema.index({ active: 1, frequency: 1 });
export const Subscriber = mongoose.model('Subscriber', SubscriberSchema);
