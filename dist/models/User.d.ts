import mongoose, { Document } from 'mongoose';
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
export declare const User: mongoose.Model<IUser, {}, {}, {}, mongoose.Document<unknown, {}, IUser, {}, {}> & IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
