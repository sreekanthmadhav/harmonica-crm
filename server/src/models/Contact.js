import mongoose from 'mongoose';
import { ObjectId, ownerField, consentSchema, baseOptions } from './common.js';

const contactSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true },
    account: { type: ObjectId, ref: 'Account', index: true },
    title: String,
    department: String,
    email: { type: String, lowercase: true, trim: true },
    phone: String,
    whatsapp: String,
    linkedin: String,
    persona: { type: String, index: true },
    decisionRole: {
      type: String,
      enum: ['economic_buyer', 'technical_buyer', 'user', 'influencer', 'champion', 'other'],
      default: 'other',
    },
    consent: { type: consentSchema, default: () => ({}) },
    tags: [String],
    notes: String,
    owner: ownerField,
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);
contactSchema.virtual('name').get(function name() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});
contactSchema.index({ firstName: 'text', lastName: 'text', email: 'text' });

export default mongoose.model('Contact', contactSchema);
