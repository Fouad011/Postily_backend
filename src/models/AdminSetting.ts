import mongoose, { Schema, Document } from 'mongoose';
import { SERVICE_NOTICE } from '../config/serviceNotice.js';

export interface IAdminSetting extends Document {
  key: string;
  freeBalanceMad: number;
  applicationPriceMad: number;
  analysisFeeMad: number;
  cvAnalysisFeeMad: number;
  bankName: string;
  bankAccountName: string;
  bankAccountIban: string;
  bankAccountRib: string;
  bankSwift?: string;
  bankInstructions: string;
  serviceNoticeEnabled: boolean;
  serviceNoticeTitleFr: string;
  serviceNoticeTitleAr: string;
  serviceNoticeMessageFr: string;
  serviceNoticeMessageAr: string;
  aiProvider: 'openai' | 'groq' | 'gemini';
  aiModel: string;
  minMatchScore: number;
  maxJobsAnalyzedPerUserPerDay: number;
  maxEmailsPerUserPerDay: number;
  maxAutonomousApplicationsPerDay: number;
  maxAutonomousApplicationsPerRun: number;
  jobMatchThreshold: number;
  autonomousEnabledGlobal: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSettingSchema = new Schema<IAdminSetting>(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    freeBalanceMad: { type: Number, required: true, default: 10, min: 0 },
    applicationPriceMad: { type: Number, required: true, default: 0.10, min: 0 },
    analysisFeeMad: { type: Number, required: true, default: 0.20, min: 0 },
    cvAnalysisFeeMad: { type: Number, required: true, default: 0.10, min: 0 },
    bankName: { type: String, default: '' },
    bankAccountName: { type: String, default: '' },
    bankAccountIban: { type: String, default: '' },
    bankAccountRib: { type: String, default: '' },
    bankSwift: { type: String, default: '' },
    bankInstructions: { type: String, default: '' },
    serviceNoticeEnabled: { type: Boolean, default: true },
    serviceNoticeTitleFr: { type: String, default: SERVICE_NOTICE.title.fr },
    serviceNoticeTitleAr: { type: String, default: SERVICE_NOTICE.title.ar },
    serviceNoticeMessageFr: { type: String, default: SERVICE_NOTICE.message.fr },
    serviceNoticeMessageAr: { type: String, default: SERVICE_NOTICE.message.ar },
    aiProvider: { type: String, enum: ['openai', 'groq', 'gemini'], default: 'openai' },
    aiModel: { type: String, default: '' },
    minMatchScore: { type: Number, default: 70, min: 0, max: 100 },
    maxJobsAnalyzedPerUserPerDay: { type: Number, default: 50, min: 0 },
    maxEmailsPerUserPerDay: { type: Number, default: 20, min: 0 },
    maxAutonomousApplicationsPerDay: { type: Number, default: 10, min: 0 },
    maxAutonomousApplicationsPerRun: { type: Number, default: 3, min: 0 },
    jobMatchThreshold: { type: Number, default: 60, min: 0, max: 100 },
    autonomousEnabledGlobal: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

export const AdminSetting = mongoose.model<IAdminSetting>('AdminSetting', AdminSettingSchema);
