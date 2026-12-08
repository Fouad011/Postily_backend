import mongoose, { Schema } from 'mongoose';
import { BilingualSchema, OptionalBilingualSchema } from './Organization.js';
const ArticleSchema = new Schema({
    title: { type: BilingualSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: OptionalBilingualSchema, default: () => ({ ar: '', fr: '' }) },
    content: { type: BilingualSchema, required: true },
    coverImage: { type: String, default: '' },
    category: { type: Schema.Types.ObjectId, ref: 'Category' },
    tags: { type: [String], default: [] },
    authorName: { type: String, default: 'Rédaction Postily' },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    views: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
}, { timestamps: true });
ArticleSchema.index({ 'title.fr': 'text', 'title.ar': 'text', 'content.fr': 'text', 'content.ar': 'text', tags: 'text' }, { default_language: 'none' });
ArticleSchema.index({ status: 1, publishedAt: -1 });
export const Article = mongoose.model('Article', ArticleSchema);
