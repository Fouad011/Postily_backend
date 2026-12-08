import mongoose, { Schema, Document } from 'mongoose';
import { BilingualSchema, BilingualText } from './Organization.js';

export interface ICategory extends Document {
  name: BilingualText;
  slug: string;
  icon?: string;
  description?: { ar?: string; fr?: string };
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    icon: { type: String, default: 'briefcase' },
    description: {
      ar: { type: String, default: '' },
      fr: { type: String, default: '' },
    },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CategorySchema.index({ order: 1 });

export const Category = mongoose.model<ICategory>('Category', CategorySchema);
