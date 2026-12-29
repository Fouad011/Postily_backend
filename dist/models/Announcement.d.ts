import mongoose, { Document, Types } from 'mongoose';
import { BilingualText } from './Organization.js';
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
export declare const Announcement: mongoose.Model<IAnnouncement, {}, {}, {}, mongoose.Document<unknown, {}, IAnnouncement, {}, {}> & IAnnouncement & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
