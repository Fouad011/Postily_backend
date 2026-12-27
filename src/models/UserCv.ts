import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICvExperience {
  title: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface ICvEducation {
  degree: string;
  school: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
}

export type CvProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface IAiCvProfile {
  title: string;
  skills: string[];
  experiences: Array<{ title: string; company: string; startDate: string; endDate: string; description: string }>;
  education: Array<{ degree: string; school: string; startDate: string; endDate: string; description: string }>;
  languages: Array<{ language: string; level: string }>;
  certifications: Array<{ title: string; issuer: string; date: string }>;
  level: string;
  preferredCity: string;
}

export interface ICvLanguage { language: string; level: string; }
export interface ICvCertification { title: string; issuer: string; date: string; }
export interface ICvProject { name: string; description: string; link: string; }

export interface IUserCv extends Document {
  user: Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  location: string;
  linkedIn: string;
  portfolio: string;
  professionalTitle: string;
  summary: string;
  education: ICvEducation[];
  experience: ICvExperience[];
  skills: string[];
  personalSkills: string[];
  languages: ICvLanguage[];
  certifications: ICvCertification[];
  projects: ICvProject[];
  interests: string;
  otherInformation: string;
  originalPdf?: {
    name: string;
    url: string; // internal storage path/url
    storagePath: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
  };
  extractedText?: string;
  aiExtracted?: Record<string, unknown>;
  aiProfile?: IAiCvProfile;
  aiProfileHash?: string;
  contentHash?: string;
  processingStatus: CvProcessingStatus;
  processingError?: string;
  isActive: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<ICvExperience>({
  title: { type: String, default: '' },
  company: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  current: { type: Boolean, default: false },
  description: { type: String, default: '' },
}, { _id: false });

const EducationSchema = new Schema<ICvEducation>({
  degree: { type: String, default: '' },
  school: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  description: { type: String, default: '' },
}, { _id: false });

const LanguageSchema = new Schema({ language: { type: String, default: '' }, level: { type: String, default: '' } }, { _id: false });
const CertificationSchema = new Schema({ title: { type: String, default: '' }, issuer: { type: String, default: '' }, date: { type: String, default: '' } }, { _id: false });
const ProjectSchema = new Schema({ name: { type: String, default: '' }, description: { type: String, default: '' }, link: { type: String, default: '' } }, { _id: false });

const UserCvSchema = new Schema<IUserCv>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fullName: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    linkedIn: { type: String, default: '', trim: true },
    portfolio: { type: String, default: '', trim: true },
    professionalTitle: { type: String, default: '', trim: true },
    summary: { type: String, default: '' },
    education: { type: [EducationSchema], default: [] },
    experience: { type: [ExperienceSchema], default: [] },
    skills: { type: [String], default: [] },
    personalSkills: { type: [String], default: [] },
    languages: { type: [Schema.Types.Mixed], default: [] } as any,
    certifications: { type: [Schema.Types.Mixed], default: [] } as any,
    projects: { type: [ProjectSchema], default: [] },
    interests: { type: String, default: '' },
    otherInformation: { type: String, default: '' },
    originalPdf: {
      name: String,
      url: String,
      storagePath: String,
      mimeType: String,
      size: Number,
      uploadedAt: Date,
    },
    extractedText: { type: String, default: '' },
    aiExtracted: { type: Schema.Types.Mixed },
    aiProfile: { type: Schema.Types.Mixed },
    aiProfileHash: { type: String, default: '' },
    contentHash: { type: String, default: '' },
    processingStatus: { type: String, enum: ['pending', 'processing', 'ready', 'failed'], default: 'pending' },
    processingError: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

UserCvSchema.index({ user: 1, isActive: 1 });
UserCvSchema.index({ user: 1, processingStatus: 1 });

export const UserCv = mongoose.model<IUserCv>('UserCv', UserCvSchema);
