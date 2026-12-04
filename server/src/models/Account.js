import mongoose from 'mongoose';
import { ObjectId, ownerField, addressSchema, baseOptions } from './common.js';

const siteSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: String,
  connectedLoadKw: Number,
  contractDemandKva: Number,
  meters: Number,
  transformers: Number,
  dgSets: Number,
  notes: String,
});

const accountSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    type: { type: String, enum: ['prospect', 'customer', 'partner', 'channel', 'churned'], default: 'prospect' },
    industry: String,
    website: String,
    phone: String,
    email: String,
    gstin: String,
    employees: Number,
    annualEnergySpend: Number,
    address: { type: addressSchema, default: () => ({}) },
    sites: [siteSchema],
    tags: [String],
    notes: String,
    owner: ownerField,
    createdBy: { type: ObjectId, ref: 'User' },
    health: { type: String, enum: ['good', 'watch', 'at_risk'], default: 'good' },
    // Worked out from won deals across every company in the group (services/care.js). Do not edit by hand.
    relationship: {
      tier: { type: String, enum: ['prospect', 'new_customer', 'repeat', 'group', 'key_account'], default: 'prospect', index: true },
      // A customer with no recorded contact for 90 days.
      dormant: { type: Boolean, default: false, index: true },
      wonDeals: { type: Number, default: 0 },
      lifetimeValue: { type: Number, default: 0 },
      firms: [{ type: ObjectId, ref: 'Company' }],
      firstWonAt: Date,
      lastWonAt: Date,
      lastTouchAt: Date,
      refreshedAt: Date,
    },
  },
  baseOptions,
);
accountSchema.index({ name: 'text', industry: 'text' });

export default mongoose.model('Account', accountSchema);
