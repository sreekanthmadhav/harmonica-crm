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
    // What must be done at this stage (config/checklists.js). Ticks are stored on the deal by item key.
    checklist: [{ _id: false, key: { type: String, required: true }, label: { type: String, required: true }, auto: String }],
  },
  { _id: false },
);

/**
 * `profile` holds the business and customer profile (see seed/profiles.js for the full shape):
 *   summary, businessModel, howTheyBuy, idealCustomer, valueProps, salesMotion, salesCycle, qualification,
 *   segments [{ name, description }], personas [{ key, name, audience, segment, role, goals, pains, triggers,
 *   channels, objections, offer, firstStep }], journey, returningCustomers { definition, treatment },
 *   crossSell, marketing, sales, product, kpis, websiteFixes, twoSided, openDecision, version.
 * Persona `key`s are stored on leads, deals and contacts: rename a persona freely, keep its key.
 * Stored as Mixed so the profile can grow without migrations; the companies route validates personas.
 */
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
    profile: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    // How this company sells and delivers (seed/setup.js): names, sources, industries, own fields, after-sale track.
    key: { type: String, trim: true, index: true },
    terms: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    leadSources: [String],
    industries: [String],
    fields: { type: mongoose.Schema.Types.Mixed, default: () => ({ lead: [], deal: [] }) },
    delivery: [{ _id: false, key: String, label: String }],
    setupVersion: { type: Number, default: 0 },
    // When the starter call scripts were added (once; scripts deleted later are not added back).
    starterScriptsAt: Date,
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
