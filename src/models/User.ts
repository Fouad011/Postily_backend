import mongoose, { Schema, Document } from 'mongoose';
import { IUserConsent } from '../config/consent.js';

export type UserAgentMode = 'paused' | 'semi_auto' | 'auto';

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  location?: string;
  professionalTitle?: string;
  active: boolean;
  emailVerified: boolean;
  walletBalanceCents: number;
  registrationCreditGrantedAt?: Date;
  agentMode: UserAgentMode;
  autonomousEnabled: boolean;
  autonomousConsentAt?: Date;
  maxAutonomousApplicationsPerDay: number;
  minMatchScore: number;
  maxAgeWithoutDeadlineDays: 30 | 90;
  preferredOfferType: 'all' | 'job' | 'internship';
  preferredLanguage: 'fr' | 'ar';
  consent?: IUserConsent;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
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
  },
  { timestamps: true }
);

UserSchema.index({ createdAt: -1 });

export const User = mongoose.model<IUser>('User', UserSchema);
