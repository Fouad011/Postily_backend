import mongoose, { Document } from 'mongoose';
export type AdminRole = 'admin' | 'editor';
export interface IAdminUser extends Document {
    name: string;
    email: string;
    passwordHash: string;
    role: AdminRole;
    active: boolean;
    mustChangePassword: boolean;
    passwordChangedAt?: Date;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
export declare const AdminUser: mongoose.Model<IAdminUser, {}, {}, {}, mongoose.Document<unknown, {}, IAdminUser, {}, {}> & IAdminUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
