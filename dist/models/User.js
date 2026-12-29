import mongoose, { Schema } from 'mongoose';
const UserSchema = new Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    location: { type: String, default: '', trim: true },
    professionalTitle: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    walletBalanceCents: { type: Number, required: true, default: 0, min: 0 },
    registrationCreditGrantedAt: { type: Date },
    agentMode: { type: String, enum: ['paused', 'semi_auto', 'auto'], default: 'paused' },
    autonomousEnabled: { type: Boolean, default: false },
    autonomousConsentAt: { type: Date },
    maxAutonomousApplicationsPerDay: { type: Number, default: 5, min: 0 },
    minMatchScore: { type: Number, default: 70, min: 0, max: 100 },
    maxAgeWithoutDeadlineDays: { type: Number, enum: [30, 90], default: 30 },
    preferredOfferType: { type: String, enum: ['all', 'job', 'internship'], default: 'all' },
    preferredLanguage: { type: String, enum: ['fr', 'ar'], default: 'fr' },
    consent: {
        termsAcceptedAt: { type: Date },
        termsVersion: { type: String },
        privacyAcceptedAt: { type: Date },
        privacyVersion: { type: String },
        aiProcessingAcceptedAt: { type: Date },
        aiProcessingVersion: { type: String },
    },
    lastLoginAt: { type: Date },
}, { timestamps: true });
UserSchema.index({ createdAt: -1 });
export const User = mongoose.model('User', UserSchema);
