import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminSetting extends Document {
  key: string;
  freeBalanceMad: number;
  applicationPriceMad: number;
  cancellationFeeMad: number;
  bankName: string;
  bankAccountName: string;
  bankAccountIban: string;
  bankAccountRib: string;
  bankSwift?: string;
  bankInstructions: string;
  aiProvider: 'openai' | 'groq' | 'gemini';
  aiModel: string;
  minMatchScore: number;
  maxJobsAnalyzedPerUserPerDay: number;
  maxEmailsPerUserPerDay: number;
  maxAutonomousApplicationsPerDay: number;
  maxAutonomousApplicationsPerRun: number;
  jobMatchThreshold: number;
  maxAgeWithoutDeadlineDays: 30 | 90;
  autonomousEnabledGlobal: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSettingSchema = new Schema<IAdminSetting>(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    freeBalanceMad: { type: Number, required: true, default: 10, min: 0 },
    applicationPriceMad: { type: Number, required: true, default: 0.3, min: 0 },
    cancellationFeeMad: { type: Number, required: true, default: 0.15, min: 0 },
    bankName: { type: String, default: '' },
    bankAccountName: { type: String, default: '' },
    bankAccountIban: { type: String, default: '' },
    bankAccountRib: { type: String, default: '' },
    bankSwift: { type: String, default: '' },
    bankInstructions: { type: String, default: '' },
    aiProvider: { type: String, enum: ['openai', 'groq', 'gemini'], default: 'openai' },
    aiModel: { type: String, default: '' },
    minMatchScore: { type: Number, default: 70, min: 0, max: 100 },
    maxJobsAnalyzedPerUserPerDay: { type: Number, default: 50, min: 0 },
    maxEmailsPerUserPerDay: { type: Number, default: 20, min: 0 },
    maxAutonomousApplicationsPerDay: { type: Number, default: 10, min: 0 },
    maxAutonomousApplicationsPerRun: { type: Number, default: 3, min: 0 },
    jobMatchThreshold: { type: Number, default: 60, min: 0, max: 100 },
    maxAgeWithoutDeadlineDays: { type: Number, enum: [30, 90], default: 30 },
    autonomousEnabledGlobal: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

export const AdminSetting = mongoose.model<IAdminSetting>('AdminSetting', AdminSettingSchema);
