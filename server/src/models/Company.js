import mongoose from 'mongoose';
import { DEAL_STAGES, USE_CASES } from '../config/pipeline.js';
import { baseOptions } from './common.js';

/**
 * A company (business entity) in the group, e.g. Kabani Tech, Harmonica Energy, OneIQ, Eventribe.
 * Records point at their company through a `firm` field (Lead already uses `company` for the prospect's company name).
 * Leads, deals, products, campaigns, automations, subscriptions, tasks and messages belong to one company.
 * Accounts and contacts are a shared customer master across the group.
 */
const stageSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    probability: { type: Number, min: 0, max: 100, default: 50 },
  },
  { _id: false },
);

/** A customer persona: who buys, why, and how to reach them. */
const personaSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    // buyer: pays us. partner: refers or resells. user: uses the product but is not the buyer (e.g. event attendees).
    audience: { type: String, enum: ['buyer', 'partner', 'user'], default: 'buyer' },
    segment: String,
    role: String,
    description: String,
    pains: [String],
    goals: [String],
    triggers: [String],
    channels: [String],
    offer: String,
  },
  { _id: false },
);

const profileSchema = new mongoose.Schema(
  {
    summary: String,
    idealCustomer: String,
    segments: [String],
    valueProps: [String],
    salesMotion: String,
    salesCycle: String,
    retention: String,
    keyMetrics: [String],
    qualification: [String], // questions a BDM asks to qualify a lead
    salesTodos: [String],
    marketingTodos: [String],
    productTodos: [String],
    crossSell: [String], // which group companies to introduce, and when
  },
  { _id: false },
);

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    shortName: { type: String, trim: true },
    domain: { type: String, trim: true, lowercase: true },
    website: String,
    tagline: String,
    description: String,
    brandColor: { type: String, default: '#CC0000' },
    logoUrl: String,
    email: String,
    phone: String,
    gstin: String,
    currency: { type: String, default: 'INR' },
    // Open stages in order; 'won' and 'lost' are always added at the end.
    pipeline: { type: [stageSchema], default: () => DEAL_STAGES.filter((s) => !['won', 'lost'].includes(s.key)) },
    useCases: { type: [String], default: () => [...USE_CASES] },
    profile: { type: profileSchema, default: () => ({}) },
    personas: [personaSchema],
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  baseOptions,
);

companySchema.path('pipeline').validate((v) => v.length > 0 && new Set(v.map((s) => s.key)).size === v.length && !v.some((s) => ['won', 'lost'].includes(s.key)), 'Stages need unique keys, and cannot be called won or lost');

const WON = { key: 'won', label: 'Won', probability: 100 };
const LOST = { key: 'lost', label: 'Lost', probability: 0 };

/** Full stage list including won/lost. */
export function stagesOf(company) {
  const open = company?.pipeline?.length ? company.pipeline.map((s) => (s.toObject ? s.toObject() : s)) : DEAL_STAGES.filter((s) => !['won', 'lost'].includes(s.key));
  return [...open, WON, LOST];
}

export const slugKey = (label) => String(label).toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

export default mongoose.model('Company', companySchema);
