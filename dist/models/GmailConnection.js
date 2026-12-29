import mongoose, { Schema } from 'mongoose';
const GmailConnectionSchema = new Schema({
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
}, { timestamps: true });
export const GmailConnection = mongoose.model('GmailConnection', GmailConnectionSchema);
