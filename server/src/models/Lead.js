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
    createdBy: { type: ObjectId, ref: 'User' },
    nextFollowUpAt: Date,
    convertedAt: Date,
    convertedAccount: { type: ObjectId, ref: 'Account' },
    convertedContact: { type: ObjectId, ref: 'Contact' },
    convertedDeal: { type: ObjectId, ref: 'Deal' },
    // Customer persona key from the company's profile (e.g. 'plant_head').
    persona: { type: String, index: true },
    // Set when the enquiry comes from someone who has bought from the group before (services/care.js).
    returningCustomer: { type: Boolean, default: false, index: true },
    matchedAccount: { type: ObjectId, ref: 'Account' },
  },
  baseOptions,
);

leadSchema.virtual('name').get(function name() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});
leadSchema.index({ firstName: 'text', lastName: 'text', company: 'text', email: 'text' });

export default mongoose.model('Lead', leadSchema);
