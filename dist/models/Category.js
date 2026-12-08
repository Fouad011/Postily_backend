import mongoose, { Schema } from 'mongoose';
import { BilingualSchema } from './Organization.js';
const CategorySchema = new Schema({
    name: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    icon: { type: String, default: 'briefcase' },
    description: {
        ar: { type: String, default: '' },
        fr: { type: String, default: '' },
    },
    order: { type: Number, default: 0 },
}, { timestamps: true });
CategorySchema.index({ order: 1 });
export const Category = mongoose.model('Category', CategorySchema);
