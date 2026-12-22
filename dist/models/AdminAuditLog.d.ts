import mongoose, { Document, Types } from 'mongoose';
export interface IAdminAuditLog extends Document {
    adminId?: Types.ObjectId;
    adminEmail?: string;
    action: string;
    entityType: string;
    entityId?: string;
    method: string;
    path: string;
    statusCode: number;
    ipHash?: string;
    userAgent?: string;
    meta?: Record<string, unknown>;
    createdAt: Date;
}
export declare const AdminAuditLog: mongoose.Model<IAdminAuditLog, {}, {}, {}, mongoose.Document<unknown, {}, IAdminAuditLog, {}, {}> & IAdminAuditLog & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}, any>;
