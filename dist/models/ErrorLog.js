import mongoose, { Schema } from 'mongoose';
const ErrorLogSchema = new Schema({
    source: { type: String, required: true, index: true },
    message: { type: String, required: true },
    code: { type: String },
    status: { type: Number },
    context: { type: String },
    createdAt: { type: Date, default: Date.now, index: true },
});
export default mongoose.model('ErrorLog', ErrorLogSchema);
