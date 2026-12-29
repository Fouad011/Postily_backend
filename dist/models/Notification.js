import mongoose, { Schema } from 'mongoose';
const NotificationSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    readAt: { type: Date },
    data: { type: Schema.Types.Mixed },
}, { timestamps: true });
NotificationSchema.index({ user: 1, createdAt: -1 });
export const Notification = mongoose.model('Notification', NotificationSchema);
