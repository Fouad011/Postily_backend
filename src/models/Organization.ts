import mongoose, { Schema, Document } from 'mongoose';

export interface BilingualText {
  ar: string;
  fr: string;
}

export const BilingualSchema = new Schema<BilingualText>(
  {
    ar: { type: String, required: true, trim: true },
    fr: { type: String, required: true, trim: true },
  },
  { _id: false }
);

export const OptionalBilingualSchema = new Schema<Partial<BilingualText>>(
  {
    ar: { type: String, default: '', trim: true },
    fr: { type: String, default: '', trim: true },
  },
  { _id: false }
);

export type OrganizationType = 'ministry' | 'public_office' | 'private_company' | 'institution';

export interface IOrganization extends Document {
  name: BilingualText;
  slug: string;
  type: OrganizationType;
  logo?: string;
  website?: string;
  description?: Partial<BilingualText>;
  city?: string;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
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
  },
  { timestamps: true }
);

OrganizationSchema.index({ type: 1 });
OrganizationSchema.index({ 'name.fr': 'text', 'name.ar': 'text' }, { default_language: 'none' });

export const Organization = mongoose.model<IOrganization>('Organization', OrganizationSchema);
