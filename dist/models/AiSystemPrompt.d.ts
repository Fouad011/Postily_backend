import mongoose, { Document } from 'mongoose';
export type AiServiceKey = 'cv_processing' | 'cv_extraction' | 'job_matching' | 'email_generation';
export declare const AI_SERVICE_KEYS: AiServiceKey[];
export interface IAiSystemPrompt extends Document {
    service_key: AiServiceKey;
    system_prompt: string;
    is_active: boolean;
    version: number;
    createdBy?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}
export declare const AiSystemPrompt: mongoose.Model<IAiSystemPrompt, {}, {}, {}, mongoose.Document<unknown, {}, IAiSystemPrompt, {}, {}> & IAiSystemPrompt & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
