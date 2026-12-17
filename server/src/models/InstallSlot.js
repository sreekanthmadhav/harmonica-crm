import mongoose from 'mongoose';
import { baseOptions } from './common.js';

/** A date and time a customer's site team gave for installing one meter point. */
const installSlotSchema = new mongoose.Schema(
  {
    site: { type: String, required: true },
    substation: { type: String, required: true },
    meter: { type: String, required: true },
    name: { type: String, default: '' }, // the site team's name for the point, when it differs from the drawing
    date: { type: String, default: '' }, // YYYY-MM-DD, as entered (site local time)
    time: { type: String, default: '' }, // HH:MM, 24 hour
    shutdown: { type: Boolean, default: false }, // needs a shutdown / approval from a higher authority
    note: { type: String, default: '' },
    filledBy: { name: String, designation: String, phone: String },
  },
  baseOptions,
);
installSlotSchema.index({ site: 1, substation: 1, meter: 1 }, { unique: true });

export default mongoose.model('InstallSlot', installSlotSchema);
