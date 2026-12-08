import mongoose, { Schema } from 'mongoose';
export const BilingualSchema = new Schema({
    ar: { type: String, required: true, trim: true },
    fr: { type: String, required: true, trim: true },
}, { _id: false });
export const OptionalBilingualSchema = new Schema({
    ar: { type: String, default: '', trim: true },
    fr: { type: String, default: '', trim: true },
}, { _id: false });
const OrganizationSchema = new Schema({
    name: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: {
        type: String,
        enum: ['ministry', 'public_office', 'private_company', 'institution'],
        required: true,
        default: 'ministry',
    },
    logo: { type: String, default: '' },
    website: { type: String, default: '' },
    description: { type: OptionalBilingualSchema, default: () => ({ ar: '', fr: '' }) },
    city: { type: String, default: '' },
    featured: { type: Boolean, default: false },
}, { timestamps: true });
OrganizationSchema.index({ type: 1 });
OrganizationSchema.index({ 'name.fr': 'text', 'name.ar': 'text' }, { default_language: 'none' });
export const Organization = mongoose.model('Organization', OrganizationSchema);
