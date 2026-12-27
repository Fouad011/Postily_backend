import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IGmailConnection extends Document {
  user: Types.ObjectId;
  googleEmail: string;
  encryptedAccessToken?: string;
  encryptedRefreshToken?: string;
  accessTokenExpiresAt?: Date;
  scope: string;
  status: 'connected' | 'disconnected' | 'revoked' | 'error';
  lastError?: string;
  connectedAt?: Date;
  disconnectedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const GmailConnectionSchema = new Schema<IGmailConnection>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    googleEmail: { type: String, default: '', lowercase: true, trim: true },
    encryptedAccessToken: { type: String, default: '' },
    encryptedRefreshToken: { type: String, default: '' },
    accessTokenExpiresAt: { type: Date },
    scope: { type: String, default: '' },
    status: { type: String, enum: ['connected', 'disconnected', 'revoked', 'error'], default: 'disconnected' },
    lastError: { type: String, default: '' },
    connectedAt: { type: Date },
    disconnectedAt: { type: Date },
  },
  { timestamps: true }
);

export const GmailConnection = mongoose.model<IGmailConnection>('GmailConnection', GmailConnectionSchema);
