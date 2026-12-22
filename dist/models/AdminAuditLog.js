import mongoose, { Schema } from 'mongoose';
const AdminAuditLogSchema = new Schema({
    adminId: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    adminEmail: { type: String, default: '' },
    action: { type: String, required: true },
    entityType: { type: String, default: '' },
    entityId: { type: String, default: '' },
    method: { type: String, default: '' },
    path: { type: String, default: '' },
    statusCode: { type: Number, default: 0 },
    ipHash: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    meta: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false } });
AdminAuditLogSchema.index({ createdAt: -1 });
AdminAuditLogSchema.index({ adminId: 1, createdAt: -1 });
AdminAuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
export const AdminAuditLog = mongoose.model('AdminAuditLog', AdminAuditLogSchema);
