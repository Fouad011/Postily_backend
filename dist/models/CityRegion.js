import mongoose, { Schema } from 'mongoose';
import { BilingualSchema } from './Organization.js';
const CityRegionSchema = new Schema({
    regionCode: { type: String, required: true, trim: true },
    regionName: { type: BilingualSchema, required: true },
    cityName: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isMajorCity: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
}, { timestamps: true });
CityRegionSchema.index({ regionCode: 1, order: 1 });
export const CityRegion = mongoose.model('CityRegion', CityRegionSchema);
