import mongoose from 'mongoose';
import { PRODUCT_TYPES, BILLING_CYCLES } from '../config/pipeline.js';
import { baseOptions } from './common.js';

const productSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true },
    type: { type: String, enum: PRODUCT_TYPES, default: 'device' },
    category: String,
    description: String,
    price: { type: Number, required: true, min: 0 },
    billingCycle: { type: String, enum: BILLING_CYCLES, default: 'one_time' },
    unit: { type: String, default: 'unit' },
    taxPct: { type: Number, default: 18 },
    active: { type: Boolean, default: true },
  },
  baseOptions,
);

productSchema.index({ firm: 1, sku: 1 }, { unique: true });

export default mongoose.model('Product', productSchema);
