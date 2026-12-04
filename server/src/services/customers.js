import { Account, Contact, Lead, Deal, Subscription, Company } from '../models/index.js';

const digits = (s) => String(s || '').replace(/[^\d]/g, '').slice(-10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Does this enquiry come from someone we already know?
 * Looks across the whole group (any company), by email, phone, then company name.
 * Returns { account, reason } or null.
 */
export async function matchExistingCustomer({ email, phone, whatsapp, company }) {
  const mail = String(email || '').toLowerCase().trim();
  if (mail) {
    const contact = await Contact.findOne({ email: mail, account: { $ne: null } });
    if (contact) return { account: await Account.findById(contact.account), reason: `Email matches contact ${contact.firstName} ${contact.lastName || ''}`.trim() };
    const acc = await Account.findOne({ email: mail });
    if (acc) return { account: acc, reason: 'Email matches the account' };
    const converted = await Lead.findOne({ email: mail, convertedAccount: { $ne: null } });
    if (converted) return { account: await Account.findById(converted.convertedAccount), reason: 'Email matches an earlier converted lead' };
  }
  for (const p of [phone, whatsapp].map(digits).filter((d) => d.length === 10)) {
    const rx = new RegExp(`${p}$`);
    const contact = await Contact.findOne({ $or: [{ phone: rx }, { whatsapp: rx }], account: { $ne: null } });
    if (contact) return { account: await Account.findById(contact.account), reason: `Phone matches contact ${contact.firstName}` };
  }
  if (company && company.trim().length > 2) {
    const acc = await Account.findOne({ name: new RegExp(`^${escape(company.trim())}$`, 'i') });
    if (acc) return { account: acc, reason: 'Company name matches the account' };
  }
  return null;
}

/** An open lead for the same person in the same company. */
export async function findDuplicateLead({ firm, email, phone, _id }) {
  const or = [];
  if (email) or.push({ email: String(email).toLowerCase().trim() });
  const p = digits(phone);
  if (p.length === 10) or.push({ phone: new RegExp(`${p}$`) });
  if (!or.length) return null;
  return Lead.findOne({ firm, _id: { $ne: _id }, status: { $nin: ['converted', 'unqualified'] }, $or: or });
}

export function tierFor({ wonDeals, lifetimeValue, firms }) {
  if (!wonDeals) return 'prospect';
  if (lifetimeValue >= 1_000_000 || wonDeals >= 3) return 'key';
  if (wonDeals >= 2 || firms >= 2) return 'repeat';
  return 'customer';
}

/** Recompute lifetime value, tier and companies bought from for one account. */
export async function refreshAccountStats(accountId) {
  if (!accountId) return null;
  const won = await Deal.find({ account: accountId, stage: 'won' }).select('firstYearValue wonAt firm').lean();
  const firms = [...new Set(won.map((d) => String(d.firm)).filter((x) => x !== 'undefined'))];
  const dates = won.map((d) => d.wonAt).filter(Boolean).sort((a, b) => a - b);
  const stats = {
    wonDeals: won.length,
    lifetimeValue: won.reduce((a, d) => a + (d.firstYearValue || 0), 0),
    firmsBought: firms,
    firstPurchaseAt: dates[0],
    lastPurchaseAt: dates.at(-1),
  };
  stats.tier = tierFor({ ...stats, firms: firms.length });
  const acc = await Account.findById(accountId);
  if (!acc) return null;
  acc.set(stats);
  if (stats.wonDeals && acc.type === 'prospect') acc.type = 'customer';
  await acc.save();
  return acc;
}

/** Per-company relationship of an account with the group, plus cross-sell gaps. */
export async function relationship(accountId, companyIds) {
  const companies = await Company.find({ _id: { $in: companyIds } }).sort('sortOrder name').lean();
  const [deals, subs] = await Promise.all([
    Deal.find({ account: accountId, firm: { $in: companyIds } }).select('firm stage firstYearValue wonAt mrr name').lean(),
    Subscription.find({ account: accountId, firm: { $in: companyIds }, status: { $ne: 'cancelled' } }).select('firm mrr status renewalDate').lean(),
  ]);
  const rows = companies.map((c) => {
    const d = deals.filter((x) => String(x.firm) === String(c._id));
    const won = d.filter((x) => x.stage === 'won');
    const s = subs.filter((x) => String(x.firm) === String(c._id));
    const status = won.length ? (won.length > 1 ? 'repeat customer' : 'customer') : d.some((x) => !['won', 'lost'].includes(x.stage)) ? 'in pipeline' : d.length ? 'lost before' : 'not yet';
    return {
      company: { _id: c._id, name: c.name, shortName: c.shortName, brandColor: c.brandColor },
      status,
      wonDeals: won.length,
      wonValue: won.reduce((a, x) => a + (x.firstYearValue || 0), 0),
      lastWonAt: won.map((x) => x.wonAt).filter(Boolean).sort((a, b) => b - a)[0],
      openDeals: d.filter((x) => !['won', 'lost'].includes(x.stage)).length,
      openValue: d.filter((x) => !['won', 'lost'].includes(x.stage)).reduce((a, x) => a + (x.firstYearValue || 0), 0),
      mrr: s.reduce((a, x) => a + (x.mrr || 0), 0),
      nextRenewal: s.map((x) => x.renewalDate).filter(Boolean).sort((a, b) => a - b)[0],
    };
  });
  return { rows, crossSell: rows.filter((r) => r.status === 'not yet' && rows.some((x) => x.wonDeals)).map((r) => r.company) };
}

/** Compute tiers for accounts that have won deals but no stats yet (older databases). */
export async function backfillAccountStats() {
  const ids = await Deal.distinct('account', { stage: 'won', account: { $ne: null } });
  const missing = await Account.find({ _id: { $in: ids }, wonDeals: { $in: [0, null] } }).distinct('_id');
  for (const id of missing) await refreshAccountStats(id);
  return missing.length;
}
