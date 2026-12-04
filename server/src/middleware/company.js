import mongoose from 'mongoose';
import { Company } from '../models/index.js';
import { GROUP_ROLES } from '../config/roles.js';
import { forbidden } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/** Ids of the companies a user may work in. */
export async function allowedCompanyIds(user) {
  const active = await Company.find({ active: true }).sort('sortOrder name').select('_id').lean();
  const all = active.map((c) => String(c._id));
  if (GROUP_ROLES.includes(user.role) || !user.companies?.length) return all;
  const mine = new Set(user.companies.map(String));
  return all.filter((id) => mine.has(id));
}

/**
 * Reads the X-Company header ("all" or a company id) and sets:
 *   req.company        the selected company document, or null for "all companies"
 *   req.companyIds     ids the user can access
 *   req.companyFilter  Mongo filter ({ firm: … }) to merge into queries on company-owned records
 */
export const companyContext = asyncHandler(async (req, _res, next) => {
  const ids = await allowedCompanyIds(req.user);
  const header = String(req.headers['x-company'] || 'all');
  req.companyIds = ids;
  if (header !== 'all' && mongoose.isValidObjectId(header)) {
    if (!ids.includes(header)) throw forbidden('You do not have access to this company');
    req.company = await Company.findById(header);
    req.companyFilter = { firm: req.company._id };
  } else {
    req.company = null;
    req.companyFilter = { firm: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) } };
  }
  next();
});

/** Make sure a record being created lands in a company the user can access. */
export function resolveCompanyForCreate(req, bodyCompany) {
  let id = bodyCompany ? String(bodyCompany._id || bodyCompany) : req.company ? String(req.company._id) : null;
  if (!id && req.companyIds.length === 1) [id] = req.companyIds;
  if (!id) {
    const err = new Error('Pick a company for this record');
    err.status = 400;
    err.details = { firm: 'Required' };
    throw err;
  }
  if (!req.companyIds.includes(id)) throw forbidden('You do not have access to this company');
  return id;
}
