import mongoose, { Schema, Document } from 'mongoose';

export type AiServiceKey = 'cv_processing' | 'cv_extraction' | 'job_matching' | 'email_generation';

export const AI_SERVICE_KEYS: AiServiceKey[] = ['cv_processing', 'cv_extraction', 'job_matching', 'email_generation'];

export interface IAiSystemPrompt extends Document {
  service_key: AiServiceKey;
  system_prompt: string;
  is_active: boolean;
  version: number;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AiSystemPromptSchema = new Schema<IAiSystemPrompt>(
  {
    service_key: { type: String, required: true, enum: AI_SERVICE_KEYS },
    system_prompt: { type: String, required: true, minlength: 10, maxlength: 20000 },
    is_active: { type: Boolean, required: true, default: false },
    version: { type: Number, required: true, min: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

AiSystemPromptSchema.index({ service_key: 1, version: 1 }, { unique: true });
AiSystemPromptSchema.index(
  { service_key: 1 },
  { unique: true, partialFilterExpression: { is_active: true } }
);

export const AiSystemPrompt = mongoose.model<IAiSystemPrompt>('AiSystemPrompt', AiSystemPromptSchema);
