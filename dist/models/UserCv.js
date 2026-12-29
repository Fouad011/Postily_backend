import mongoose, { Schema } from 'mongoose';
const ExperienceSchema = new Schema({
    title: { type: String, default: '' },
    company: { type: String, default: '' },
    location: { type: String, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    current: { type: Boolean, default: false },
    description: { type: String, default: '' },
}, { _id: false });
const EducationSchema = new Schema({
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
const UserCvSchema = new Schema({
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
    languages: { type: [Schema.Types.Mixed], default: [] },
    certifications: { type: [Schema.Types.Mixed], default: [] },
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
}, { timestamps: true });
UserCvSchema.index({ user: 1, isActive: 1 });
UserCvSchema.index({ user: 1, processingStatus: 1 });
export const UserCv = mongoose.model('UserCv', UserCvSchema);
