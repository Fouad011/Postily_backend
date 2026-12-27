import mongoose, { Schema, Document, Types } from 'mongoose';
import { BilingualSchema, BilingualText, OptionalBilingualSchema } from './Organization.js';

export type AnnouncementType = 'job' | 'concours' | 'internship' | 'result' | 'guide';
export type DiplomaLevel = 'none' | 'bac' | 'bac2' | 'bac3' | 'bac5' | 'doctorat';
export type AnnouncementStatus = 'draft' | 'published' | 'expired';
export type ContractType = 'cdi' | 'cdd' | 'anapec' | 'stage' | 'freelance' | 'fonction_publique' | 'other';

export interface AttachmentItem {
  name: string;
  url: string;
  mimeType: string;
  size?: number;
}

export interface IAnnouncement extends Document {
  title: BilingualText;
  slug: string;
  type: AnnouncementType;
  organization: Types.ObjectId;
  cityRegion: Types.ObjectId;
  sector: Types.ObjectId;
  diplomaLevel: DiplomaLevel;
  contractType?: ContractType;
  profile?: Partial<BilingualText>;
  numberOfPositions?: number;
  publicationDate: Date;
  deadlineDate?: Date;
  examDate?: Date;
  description: BilingualText;
  requirements?: Partial<BilingualText>;
  howToApply?: Partial<BilingualText>;
  officialLink?: string;
  applicationEmail?: string;
  attachments: AttachmentItem[];
  source?: string;
  status: AnnouncementStatus;
  views: number;
  featured: boolean;
  tags: string[];
  isActive: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<AttachmentItem>(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number },
  },
  { _id: false }
);

const AnnouncementSchema = new Schema<IAnnouncement>(
  {
    title: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: {
      type: String,
      enum: ['job', 'concours', 'internship', 'result', 'guide'],
      required: true,
      default: 'concours',
    },
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    cityRegion: { type: Schema.Types.ObjectId, ref: 'CityRegion', required: true },
    sector: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    diplomaLevel: {
      type: String,
      enum: ['none', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat'],
      required: true,
      default: 'bac3',
    },
    contractType: {
      type: String,
      enum: ['cdi', 'cdd', 'anapec', 'stage', 'freelance', 'fonction_publique', 'other'],
      default: 'fonction_publique',
    },
    profile: { type: OptionalBilingualSchema, default: () => ({ ar: '', fr: '' }) },
    numberOfPositions: { type: Number, min: 0, default: 1 },
    publicationDate: { type: Date, default: Date.now },
    deadlineDate: { type: Date },
    examDate: { type: Date },
    description: { type: BilingualSchema, required: true },
    requirements: { type: OptionalBilingualSchema, default: () => ({ ar: '', fr: '' }) },
    howToApply: { type: OptionalBilingualSchema, default: () => ({ ar: '', fr: '' }) },
    officialLink: { type: String, default: '' },
    applicationEmail: { type: String, default: '' },
    attachments: { type: [AttachmentSchema], default: [] },
    source: { type: String, default: '' },
  status: {
    type: String,
    enum: ['draft', 'published', 'expired'],
    default: 'published',
  },
  isActive: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

// Text search index across bilingual title, description & tags
AnnouncementSchema.index(
  {
    'title.fr': 'text',
    'title.ar': 'text',
    'description.fr': 'text',
    'description.ar': 'text',
    tags: 'text',
  },
  { default_language: 'none', weights: { 'title.fr': 10, 'title.ar': 10, tags: 5, 'description.fr': 2, 'description.ar': 2 } }
);

// Query & filter indexes
AnnouncementSchema.index({ type: 1, status: 1, createdAt: -1 });
AnnouncementSchema.index({ cityRegion: 1, status: 1 });
AnnouncementSchema.index({ sector: 1, status: 1 });
AnnouncementSchema.index({ organization: 1, status: 1 });
AnnouncementSchema.index({ diplomaLevel: 1, status: 1 });
AnnouncementSchema.index({ deadlineDate: 1, status: 1 });
AnnouncementSchema.index({ status: 1, createdAt: -1 });
AnnouncementSchema.index({ featured: 1, status: 1, createdAt: -1 });

export const Announcement = mongoose.model<IAnnouncement>('Announcement', AnnouncementSchema);
