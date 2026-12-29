import { Router } from 'express';
import mongoose from 'mongoose';
import { User, Activity, Notification } from '../models/index.js';
import { ROLES, GROUP_ROLES } from '../config/roles.js';
import { HANDOFF_RULES } from '../config/handoffs.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/httpError.js';
import { maybeRunEscalations } from '../services/handoffs.js';

/**
 * The people side of selling:
 *   /notifications  the bell: calls handed to you, calls that are late, customers at risk
 *   /team/people    who you can hand the next call to, nearest first (you, your managers up the line, the rest)
 *   /team           Team check for managers: who has calls waiting, what is late, when each person last used the CRM
 */
const router = Router();
const DAY = 86_400_000;

router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    await maybeRunEscalations();
    const [data, unread] = await Promise.all([
      Notification.find({ user: req.user._id }).sort('-createdAt').limit(Math.min(Number(req.query.limit) || 30, 100)).populate('from', 'name avatarColor').lean(),
      Notification.countDocuments({ user: req.user._id, readAt: null }),
    ]);
    res.json({ data, unread });
  }),
);

router.post(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ ok: true });
  }),
);

router.post(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { $set: { readAt: new Date() } });
    res.json({ ok: true });
  }),
);

const label = (u) => ROLES[u.role]?.label || u.role;

router.get(
  '/team/people',
  asyncHandler(async (req, res) => {
    const firm = req.company ? String(req.company._id) : null;
    const users = await User.find({ active: true }).select('name title role manager companies avatarColor').lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    // My managers, nearest first.
    const chain = [];
    let m = byId.get(String(req.user._id))?.manager;
    while (m && !chain.includes(String(m)) && chain.length < 10) {
      chain.push(String(m));
      m = byId.get(String(m))?.manager;
    }
    const works = (u) => !firm || GROUP_ROLES.includes(u.role) || !u.companies?.length || u.companies.map(String).includes(firm);
    const people = users.filter(works).map((u) => {
      const sid = String(u._id);
      const relation = sid === String(req.user._id) ? 'me' : chain.includes(sid) ? 'manager' : String(u.manager) === String(req.user._id) ? 'report' : u.role === 'technical' ? 'technical' : 'other';
      return { _id: u._id, name: u.name, title: u.title, role: u.role, roleLabel: label(u), avatarColor: u.avatarColor, relation, level: relation === 'manager' ? chain.indexOf(sid) + 1 : 0 };
    });
    const order = { me: 0, manager: 1, technical: 2, report: 3, other: 4 };
    people.sort((a, b) => order[a.relation] - order[b.relation] || a.level - b.level || a.name.localeCompare(b.name));
    res.json({ data: people });
  }),
);

/** Everyone below a person in the reporting line (their reports, their reports' reports…). */
async function below(userId) {
  const out = [];
  let frontier = [userId];
  for (let depth = 0; depth < 6 && frontier.length; depth += 1) {
    frontier = await User.find({ manager: { $in: frontier } }).distinct('_id');
    out.push(...frontier);
  }
  return out;
}

router.get(
  '/team',
  asyncHandler(async (req, res) => {
    const scope = ROLES[req.user.role]?.scope || 'own';
    const ids = scope === 'all' ? null : [req.user._id, ...(await below(req.user._id))];
    const users = await User.find({ active: true, ...(ids ? { _id: { $in: ids } } : {}) }).populate('manager', 'name').sort('name').lean();
    const uid = users.map((u) => u._id);
    const now = new Date();
    const [open, late, handed, asked, calls] = await Promise.all([
      Activity.aggregate([{ $match: { owner: { $in: uid }, done: false } }, { $group: { _id: '$owner', n: { $sum: 1 } } }]),
      Activity.aggregate([{ $match: { owner: { $in: uid }, done: false, dueAt: { $lt: now } } }, { $group: { _id: '$owner', n: { $sum: 1 } } }]),
      Activity.aggregate([{ $match: { owner: { $in: uid }, done: false, handoff: true } }, { $group: { _id: '$owner', n: { $sum: 1 }, late: { $sum: { $cond: [{ $lt: ['$dueAt', now] }, 1, 0] } } } }]),
      Activity.aggregate([{ $match: { requestedBy: { $in: uid }, done: false, handoff: true } }, { $group: { _id: '$requestedBy', n: { $sum: 1 } } }]),
      Activity.aggregate([{ $match: { owner: { $in: uid }, done: true, type: { $in: ['call', 'meeting', 'site_visit', 'demo', 'whatsapp'] }, completedAt: { $gte: new Date(now - 7 * DAY) } } }, { $group: { _id: '$owner', n: { $sum: 1 } } }]),
    ]);
    const map = (rows, k = 'n') => new Map(rows.map((r) => [String(r._id), r[k]]));
    const [o, l, h, hl, a, c] = [map(open), map(late), map(handed), map(handed, 'late'), map(asked), map(calls)];
    const quietSince = new Date(now - HANDOFF_RULES.inactiveDays * DAY);
    const data = users.map((u) => {
      const k = String(u._id);
      const seen = u.lastSeenAt || u.lastLoginAt || null;
      const row = {
        _id: u._id, name: u.name, title: u.title, role: u.role, roleLabel: label(u), avatarColor: u.avatarColor, manager: u.manager,
        lastSeenAt: seen, lastLoginAt: u.lastLoginAt || null,
        open: o.get(k) || 0, overdue: l.get(k) || 0, handedToThem: h.get(k) || 0, handedLate: hl.get(k) || 0, askedOfOthers: a.get(k) || 0, calls7d: c.get(k) || 0,
      };
      row.inactive = row.open > 0 && (!seen || new Date(seen) < quietSince);
      return row;
    });
    data.sort((x, y) => Number(y.inactive) - Number(x.inactive) || y.handedLate - x.handedLate || y.overdue - x.overdue || x.name.localeCompare(y.name));
    res.json({ data, rules: HANDOFF_RULES });
  }),
);

export default router;
