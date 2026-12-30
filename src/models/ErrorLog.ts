import mongoose, { Document, Schema } from 'mongoose';

export interface IErrorLog extends Document {
  source: string;
  message: string;
  code?: string;
  status?: number;
  context?: string;
  createdAt: Date;
}

const ErrorLogSchema: Schema = new Schema({
  source: { type: String, required: true, index: true },
  message: { type: String, required: true },
  code: { type: String },
  status: { type: Number },
  context: { type: String },
  createdAt: { type: Date, default: Date.now, index: true },
});

export default mongoose.model<IErrorLog>('ErrorLog', ErrorLogSchema);
