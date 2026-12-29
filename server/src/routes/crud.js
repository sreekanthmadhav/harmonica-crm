import { Router } from 'express';
import mongoose from 'mongoose';
import { authorize, scopeFilter, recordScope } from '../middleware/auth.js';
import { ROLES } from '../config/roles.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/httpError.js';
import { emit } from '../services/events.js';
import { resolveCompanyForCreate } from '../middleware/company.js';

// Customer stats and returning-customer flags are worked out by services/customers.js, never sent by clients.
const PROTECTED = ['_id', 'id', 'createdBy', 'createdAt', 'updatedAt', '__v', 'tier', 'lifetimeValue', 'wonDeals', 'firmsBought', 'firstPurchaseAt', 'lastPurchaseAt', 'lastTouchAt', 'dormant', 'returning', 'existingAccount', 'matchReason', 'duplicateOf'];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function cleanBody(body, extraProtected = []) {
  const out = { ...body };
  for (const k of [...PROTECTED, ...extraProtected]) delete out[k];
  return out;
}

/** Sales ('own' scope) users can only own their own records. */
export function enforceOwner(user, body, isCreate) {
  const scope = ROLES[user.role]?.scope;
  if (scope === 'own') {
    if (isCreate || 'owner' in body) body.owner = user._id;
  } else if (isCreate && !body.owner) {
    body.owner = user._id;
  }
  if ('owner' in body && !body.owner) {
    if (isCreate) body.owner = user._id;
    else delete body.owner;
  }
  return body;
}

/**
 * Builds list/get/create/update/delete routes for a model with role checks,
 * row-level scoping, search, filtering, paging and domain events.
 */
export function makeCrudRouter({
  Model,
  resource,
  kind,
  populate = [],
  searchFields = [],
  filterFields = [],
  defaultSort = '-updatedAt',
  ownerScoped = true,
  companyScoped = true,
  extraFilter,
  beforeCreate,
  afterCreate,
  afterUpdate,
  router = Router(),
}) {
  const firmPop = { path: 'firm', select: 'name shortName brandColor pipeline useCases key terms delivery' };
  const pop = companyScoped && !populate.some((p) => p.path === 'firm') ? [...populate, firmPop] : populate;
  const shared = Boolean(Model.schema.path('team'));
  const scoped = async (user, req) => ({ ...(ownerScoped ? await (shared ? recordScope(user) : scopeFilter(user)) : {}), ...(companyScoped && req ? req.companyFilter : {}) });

  router.get(
    '/',
    authorize(resource, 'read'),
    asyncHandler(async (req, res) => {
      const filter = { ...(await scoped(req.user, req)) };
      const { q, page = 1, limit = 25, sort = defaultSort } = req.query;
      if (q && searchFields.length) {
        const rx = new RegExp(escapeRegex(String(q)), 'i');
        filter.$or = searchFields.map((f) => ({ [f]: rx }));
      }
      for (const f of filterFields) {
        const v = req.query[f];
        if (v === undefined || v === '') continue;
        if (v === 'me') filter[f] = req.user._id;
        else if (v === 'true' || v === 'false') filter[f] = v === 'true';
        else if (String(v).includes(',')) filter[f] = { $in: String(v).split(',') };
        else filter[f] = v;
      }
      if (extraFilter) Object.assign(filter, await extraFilter(req));
      const lim = Math.min(Number(limit) || 25, 500);
      const skip = (Math.max(Number(page), 1) - 1) * lim;
      const [data, total] = await Promise.all([
        Model.find(filter).sort(String(sort)).skip(skip).limit(lim).populate(pop),
        Model.countDocuments(filter),
      ]);
      res.json({ data, total, page: Number(page), pages: Math.ceil(total / lim) || 1 });
    }),
  );

  router.get(
    '/:id',
    authorize(resource, 'read'),
    asyncHandler(async (req, res) => {
      if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
      const doc = await Model.findOne({ _id: req.params.id, ...(await scoped(req.user, req)) }).populate(pop);
      if (!doc) throw notFound();
      res.json(doc);
    }),
  );

  router.post(
    '/',
    authorize(resource, 'create'),
    asyncHandler(async (req, res) => {
      let body = cleanBody(req.body);
      if (ownerScoped) body = enforceOwner(req.user, body, true);
      else if (Model.schema.path('owner') && !body.owner) body.owner = req.user._id;
      if (companyScoped) body.firm = resolveCompanyForCreate(req, body.firm);
      if (beforeCreate) body = (await beforeCreate(body, req)) || body;
      const doc = new Model({ ...body, createdBy: req.user._id });
      await doc.save();
      if (afterCreate) await afterCreate(doc, req);
      await doc.populate(pop);
      if (kind) emit(`${kind}.created`, { kind, record: doc, user: req.user });
      res.status(201).json(doc);
    }),
  );

  router.patch(
    '/:id',
    authorize(resource, 'update'),
    asyncHandler(async (req, res) => {
      const doc = await Model.findOne({ _id: req.params.id, ...(await scoped(req.user, req)) });
      if (!doc) throw notFound();
      let body = cleanBody(req.body);
      if (ownerScoped) body = enforceOwner(req.user, body, false);
      if (companyScoped && body.firm) body.firm = resolveCompanyForCreate(req, body.firm);
      const before = doc.toObject();
      doc.set(body);
      await doc.save();
      if (afterUpdate) await afterUpdate(doc, before, req);
      await doc.populate(pop);
      if (kind) {
        emit(`${kind}.updated`, { kind, record: doc, before, user: req.user });
        if ('status' in body && before.status !== doc.status) {
          emit(`${kind}.status_changed`, { kind, record: doc, before, user: req.user });
        }
      }
      res.json(doc);
    }),
  );

  router.delete(
    '/:id',
    authorize(resource, 'delete'),
    asyncHandler(async (req, res) => {
      const doc = await Model.findOneAndDelete({ _id: req.params.id, ...(await scoped(req.user, req)) });
      if (!doc) throw notFound();
      res.json({ ok: true });
    }),
  );

  return router;
}
