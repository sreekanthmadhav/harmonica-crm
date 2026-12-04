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
    // Relationship stats across all group companies (kept up to date by services/customers.js)
    // Worked out from won deals across the group by services/customers.js (see TIERS in seed/profiles.js).
    tier: { type: String, enum: ['prospect', 'customer', 'repeat', 'group', 'key'], default: 'prospect', index: true },
    // A customer with no recorded contact for 90 days.
    dormant: { type: Boolean, default: false, index: true },
    lastTouchAt: Date,
    lifetimeValue: { type: Number, default: 0 },
    wonDeals: { type: Number, default: 0 },
    firmsBought: [{ type: ObjectId, ref: 'Company' }],
    firstPurchaseAt: Date,
    lastPurchaseAt: Date,
  },
  baseOptions,
);
accountSchema.index({ name: 'text', industry: 'text' });

export default mongoose.model('Account', accountSchema);
