import mongoose from 'mongoose';
import { ObjectId, baseOptions } from './common.js';

export const SCRIPT_PURPOSES = ['first_call', 'follow_up', 'demo', 'closing', 'onboarding', 'renewal', 'win_back', 'other'];
export const SCRIPT_STATUSES = ['draft', 'live', 'retired'];

const sectionSchema = new mongoose.Schema({ heading: { type: String, trim: true }, body: String }, { _id: false });
const objectionSchema = new mongoose.Schema({ objection: { type: String, trim: true }, answer: String }, { _id: false });

/**
 * A call script for one product variant (or for every product of the company).
 * Every edit is a version: all versions of one script share the same `family`.
 * Only one version of a family is live at a time; publishing a version retires the old live one.
 * Version numbers: a minor version (1.0 -> 1.1) is a wording change; a major version (1.4 -> 2.0) is a new approach.
 */
const callScriptSchema = new mongoose.Schema(
  {
    firm: { type: ObjectId, ref: 'Company', index: true, required: true },
    family: { type: ObjectId, index: true },
    title: { type: String, required: true, trim: true },
    purpose: { type: String, enum: SCRIPT_PURPOSES, default: 'first_call' },
    // Product variants this script is for. Empty = every product of the company.
    products: [{ type: ObjectId, ref: 'Product' }],
    // Persona keys from the company profile. Empty = every persona.
    personas: [String],
    major: { type: Number, default: 1, min: 0 },
    minor: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: SCRIPT_STATUSES, default: 'draft', index: true },
    summary: String,
    sections: [sectionSchema],
    objections: [objectionSchema],
    changeNote: String,
    createdBy: { type: ObjectId, ref: 'User' },
    publishedAt: Date,
    publishedBy: { type: ObjectId, ref: 'User' },
    retiredAt: Date,
  },
  baseOptions,
);

callScriptSchema.virtual('version').get(function version() {
  return `${this.major}.${this.minor}`;
});
callScriptSchema.pre('save', function setFamily(next) {
  if (!this.family) this.family = this._id;
  next();
});
callScriptSchema.index({ family: 1, major: 1, minor: 1 }, { unique: true });

export default mongoose.model('CallScript', callScriptSchema);
