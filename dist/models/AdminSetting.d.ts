import mongoose, { Document } from 'mongoose';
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
export declare const AdminSetting: mongoose.Model<IAdminSetting, {}, {}, {}, mongoose.Document<unknown, {}, IAdminSetting, {}, {}> & IAdminSetting & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
