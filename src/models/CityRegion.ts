import mongoose, { Schema, Document } from 'mongoose';
import { BilingualSchema, BilingualText } from './Organization.js';

export interface ICityRegion extends Document {
  regionCode: string;
  regionName: BilingualText;
  cityName: BilingualText;
  slug: string;
  isMajorCity: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const CityRegionSchema = new Schema<ICityRegion>(
  {
    regionCode: { type: String, required: true, trim: true },
    regionName: { type: BilingualSchema, required: true },
    cityName: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isMajorCity: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CityRegionSchema.index({ regionCode: 1, order: 1 });

export const CityRegion = mongoose.model<ICityRegion>('CityRegion', CityRegionSchema);
