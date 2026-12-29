import mongoose from 'mongoose';
import { BILLING_CYCLES } from '../config/pipeline.js';
import Company, { stagesOf } from './Company.js';
import { ObjectId, ownerField, baseOptions } from './common.js';

const lineItemSchema = new mongoose.Schema({
  product: { type: ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  type: { type: String, default: 'device' },
  quantity: { type: Number, default: 1, min: 0 },
  unitPrice: { type: Number, default: 0, min: 0 },
  discountPct: { type: Number, default: 0, min: 0, max: 100 },
  billingCycle: { type: String, enum: BILLING_CYCLES, default: 'one_time' },
});

const MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };

const dealSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    name: { type: String, required: true, trim: true },
    account: { type: ObjectId, ref: 'Account', index: true },
    contact: { type: ObjectId, ref: 'Contact' },
    lead: { type: ObjectId, ref: 'Lead' },
    stage: { type: String, index: true },
    probability: { type: Number, min: 0, max: 100 },
    expectedCloseDate: Date,
    items: [lineItemSchema],
    oneTimeValue: { type: Number, default: 0 },
    mrr: { type: Number, default: 0 },
    firstYearValue: { type: Number, default: 0 },
    amountOverride: Number,
    currency: { type: String, default: 'INR' },
    persona: { type: String, index: true },
    // Company-specific fields (Company.fields.deal), e.g. project phase, devices, event date.
    details: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    // After-sale track (Company.delivery): where a won project / subscription / event is now.
    delivery: {
      stage: String,
      history: [{ _id: false, stage: String, at: Date, by: { type: ObjectId, ref: 'User' } }],
    },
    useCases: [String],
    sites: Number,
    devices: Number,
    source: String,
    nextStep: String,
    // When the next step is due. Every open deal should have one; it is kept in step with one open task.
    nextStepAt: Date,
    // Stage checklist ticks: { [stageKey]: { [itemKey]: { at, by } } } (see config/checklists.js).
    checks: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    lostReason: String,
    competitorNotes: String,
    tags: [String],
    owner: ownerField,
    // Everyone else working this deal (technical team, managers, CTO, CEO). They can open it and log calls on it.
    team: [{ type: ObjectId, ref: 'User', index: true }],
    // Who makes the next step when it is not the owner (handed over from Log call).
    nextStepBy: { type: ObjectId, ref: 'User' },
    createdBy: { type: ObjectId, ref: 'User' },
    stageChangedAt: Date,
    stageHistory: [{ stage: String, at: Date, by: { type: ObjectId, ref: 'User' } }],
    wonAt: Date,
    lostAt: Date,
  },
  baseOptions,
);

/** Recompute device (one-time) value, monthly recurring revenue and first-year value. */
dealSchema.methods.recalculate = function recalculate() {
  let oneTime = 0;
  let mrr = 0;
  let devices = 0;
  for (const it of this.items || []) {
    const line = it.quantity * it.unitPrice * (1 - (it.discountPct || 0) / 100);
    if (it.billingCycle === 'one_time') oneTime += line;
    else mrr += line / MONTHS[it.billingCycle];
    if (it.type === 'device') devices += it.quantity;
  }
  this.oneTimeValue = Math.round(oneTime);
  this.mrr = Math.round(mrr);
  this.firstYearValue = this.amountOverride ?? Math.round(oneTime + mrr * 12);
  if (devices && !this.devices) this.devices = devices;
};

dealSchema.pre('save', async function preSave() {
  this.recalculate();
  const company = this.firm ? await Company.findById(this.firm._id || this.firm).lean() : null;
  const stages = stagesOf(company);
  if (!this.stage) this.stage = stages[0].key;
  if (!stages.some((s) => s.key === this.stage)) throw Object.assign(new Error(`Unknown stage "${this.stage}" for this company`), { status: 400 });
  const def = stages.find((s) => s.key === this.stage);
  const useStageDefault = this.isNew ? this.probability == null : this.isModified('stage') && !this.isModified('probability');
  if (def && useStageDefault) this.probability = def.probability;
  if (this.isNew || this.isModified('stage')) {
    this.stageChangedAt = new Date();
    if (this.stage === 'won' && !this.wonAt) this.wonAt = new Date();
    if (this.stage === 'lost' && !this.lostAt) this.lostAt = new Date();
  }
});

dealSchema.virtual('weightedValue').get(function weighted() {
  return Math.round(((this.firstYearValue || 0) * (this.probability || 0)) / 100);
});

dealSchema.index({ name: 'text' });

export default mongoose.model('Deal', dealSchema);
