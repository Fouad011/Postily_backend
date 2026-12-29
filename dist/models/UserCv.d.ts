import mongoose, { Document, Types } from 'mongoose';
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
    experiences: Array<{
        title: string;
        company: string;
        startDate: string;
        endDate: string;
        description: string;
    }>;
    education: Array<{
        degree: string;
        school: string;
        startDate: string;
        endDate: string;
        description: string;
    }>;
    languages: Array<{
        language: string;
        level: string;
    }>;
    certifications: Array<{
        title: string;
        issuer: string;
        date: string;
    }>;
    level: string;
    preferredCity: string;
}
export interface ICvLanguage {
    language: string;
    level: string;
}
export interface ICvCertification {
    title: string;
    issuer: string;
    date: string;
}
export interface ICvProject {
    name: string;
    description: string;
    link: string;
}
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
        url: string;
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
export declare const UserCv: mongoose.Model<IUserCv, {}, {}, {}, mongoose.Document<unknown, {}, IUserCv, {}, {}> & IUserCv & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
