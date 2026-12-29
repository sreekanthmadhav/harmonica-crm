import mongoose from 'mongoose';
import { ACTIVITY_TYPES } from '../config/pipeline.js';
import { ObjectId, ownerField, baseOptions } from './common.js';

const activitySchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    type: { type: String, enum: ACTIVITY_TYPES, default: 'task' },
    subject: { type: String, required: true },
    notes: String,
    dueAt: Date,
    done: { type: Boolean, default: false, index: true },
    completedAt: Date,
    outcome: String,
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    lead: { type: ObjectId, ref: 'Lead', index: true },
    account: { type: ObjectId, ref: 'Account', index: true },
    contact: { type: ObjectId, ref: 'Contact', index: true },
    deal: { type: ObjectId, ref: 'Deal', index: true },
    automation: { type: ObjectId, ref: 'Automation' },
    system: { type: Boolean, default: false },
    // 'next_step': the one open follow-up task kept in step with a lead's or deal's next-step date.
    role: { type: String, index: true },
    owner: ownerField,
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

activitySchema.pre('save', function preSave(next) {
  if (this.isModified('done')) this.completedAt = this.done ? new Date() : undefined;
  next();
});

export default mongoose.model('Activity', activitySchema);
