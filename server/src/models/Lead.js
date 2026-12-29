import mongoose from 'mongoose';
import { LEAD_SOURCES, LEAD_STATUSES } from '../config/pipeline.js';
import { ObjectId, ownerField, consentSchema, baseOptions } from './common.js';

const leadSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true },
    company: { type: String, trim: true, index: true },
    title: String,
    email: { type: String, lowercase: true, trim: true },
    phone: String,
    whatsapp: String,
    persona: { type: String, index: true },
    // Company-specific answers (fields defined in Company.fields.lead), e.g. ideaStage, wageCycle, nextEventDate.
    details: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    industry: String,
    useCases: [String],
    source: { type: String, enum: LEAD_SOURCES, default: 'website' },
    status: { type: String, enum: LEAD_STATUSES, default: 'new', index: true },
    score: { type: Number, min: 0, max: 100, default: 20 },
    city: String,
    state: String,
    country: { type: String, default: 'India' },
    estimatedDevices: Number,
    estimatedValue: Number,
    connectedLoadKw: Number,
    notes: String,
    tags: [String],
    consent: { type: consentSchema, default: () => ({}) },
    campaign: { type: ObjectId, ref: 'Campaign' },
    owner: ownerField,
    // Everyone else working this customer (technical team, managers, CTO, CEO). They can open it and log calls on it.
    team: [{ type: ObjectId, ref: 'User', index: true }],
    // Who makes the next call when it is not the owner (handed over from Log call).
    nextStepBy: { type: ObjectId, ref: 'User' },
    createdBy: { type: ObjectId, ref: 'User' },
    nextFollowUpAt: Date,
    // Set automatically when the lead matches an existing customer or another open lead
    returning: { type: Boolean, default: false, index: true },
    existingAccount: { type: ObjectId, ref: 'Account' },
    matchReason: String,
    duplicateOf: { type: ObjectId, ref: 'Lead' },
    // The customer company and person this enquiry belongs to, found or created when the lead is saved.
    account: { type: ObjectId, ref: 'Account', index: true },
    contact: { type: ObjectId, ref: 'Contact', index: true },
    convertedAt: Date,
    convertedAccount: { type: ObjectId, ref: 'Account' },
    convertedContact: { type: ObjectId, ref: 'Contact' },
    convertedDeal: { type: ObjectId, ref: 'Deal' },
  },
  baseOptions,
);

leadSchema.virtual('name').get(function name() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});
leadSchema.index({ firstName: 'text', lastName: 'text', company: 'text', email: 'text' });

export default mongoose.model('Lead', leadSchema);
