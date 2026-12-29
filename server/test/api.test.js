/**
 * End-to-end API tests against a real MongoDB.
 * Uses MONGO_URI_TEST (default mongodb://localhost:27017/harmonica_crm_test) and wipes it.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
const { connectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedDatabase } = await import('../src/seed/seedDatabase.js');
const { registerAutomationListeners } = await import('../src/automation/engine.js');
const { processDueMessages } = await import('../src/automation/worker.js');
const { Message, Subscription, Company, Product, Deal, Lead } = await import('../src/models/index.js');
const { syncCompanies } = await import('../src/seed/companies.js');

let server;
let base;
const tokens = {};
let harmonicaId = 'all';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(role, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Company': harmonicaId, ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

before(async () => {
  await connectDB(process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/harmonica_crm_test');
  await mongoose.connection.dropDatabase();
  await seedDatabase({ force: true });
  registerAutomationListeners();
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
  for (const [role, email] of [['director', 'director@harmonica.local'], ['bdm', 'bdm@harmonica.local'], ['sales', 'sales@harmonica.local'], ['sales3', 'sales3@harmonica.local'], ['marketing', 'marketing@harmonica.local']]) {
    const r = await call(null, 'POST', '/auth/login', { email, password: 'Harmonica@123' });
    assert.equal(r.status, 200, `login ${role}`);
    tokens[role] = r.body.token;
  }
  harmonicaId = 'all';
  const cos = (await call('director', 'GET', '/companies')).body.data;
  harmonicaId = cos.find((c) => c.shortName === 'Harmonica')._id;
});

after(async () => {
  server?.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('rejects bad credentials and missing tokens', async () => {
  assert.equal((await call(null, 'POST', '/auth/login', { email: 'director@harmonica.local', password: 'nope' })).status, 401);
  assert.equal((await call(null, 'GET', '/leads')).status, 401);
});

test('sales sees only own leads; BDM sees team; director sees all', async () => {
  const all = (await call('director', 'GET', '/leads?limit=500')).body;
  const team = (await call('bdm', 'GET', '/leads?limit=500')).body;
  const own = (await call('sales3', 'GET', '/leads?limit=500')).body;
  assert.ok(all.total > team.total && team.total > own.total);
  assert.ok(own.data.every((l) => l.owner.name === 'Arjun Rao'));
});

test('role permissions are enforced', async () => {
  assert.equal((await call('sales', 'DELETE', '/leads/000000000000000000000000')).status, 403);
  assert.equal((await call('sales', 'POST', '/products', { sku: 'X', name: 'X', price: 1 })).status, 403);
  assert.equal((await call('marketing', 'POST', '/deals', { name: 'x' })).status, 403);
  assert.equal((await call('sales', 'POST', '/users', { name: 'x', email: 'x@x.com', role: 'admin', password: '12345678' })).status, 403);
});

test('sales cannot assign a lead to someone else', async () => {
  const users = (await call('director', 'GET', '/users')).body.data;
  const other = users.find((u) => u.role === 'director');
  const r = await call('sales', 'POST', '/leads', { firstName: 'Own', company: 'Test', owner: other._id });
  assert.equal(r.status, 201);
  assert.equal(r.body.owner.name, 'Vivek Krishnan');
});

test('website lead triggers the welcome automation (email, WhatsApp, task)', async () => {
  const r = await call('sales', 'POST', '/leads', { firstName: 'Auto', company: 'Auto Co', email: 'auto@example.com', whatsapp: '+919999900000', source: 'website', consent: { email: true, whatsapp: true } });
  await wait(300);
  const msgs = await Message.find({ lead: r.body._id });
  assert.deepEqual(msgs.map((m) => m.channel).sort(), ['email', 'whatsapp']);
  const tasks = (await call('sales', 'GET', `/activities?lead=${r.body._id}`)).body.data;
  assert.equal(tasks.length, 1);
});

test('WhatsApp step is skipped without consent', async () => {
  const r = await call('sales', 'POST', '/leads', { firstName: 'NoWa', email: 'nowa@example.com', whatsapp: '+919999911111', source: 'website', consent: { email: true, whatsapp: false } });
  await wait(300);
  const wa = await Message.findOne({ lead: r.body._id, channel: 'whatsapp' });
  assert.equal(wa.status, 'skipped');
});

test('worker sends due messages in simulated mode', async () => {
  await Message.updateMany({ status: 'queued' }, { scheduledAt: new Date(Date.now() - 1000) });
  const n = await processDueMessages(500);
  assert.ok(n > 0);
  const sent = await Message.findOne({ status: 'sent', simulated: true });
  assert.ok(sent);
});

test('lead conversion creates account, contact and deal', async () => {
  const lead = (await call('sales', 'POST', '/leads', { firstName: 'Conv', company: 'Convert Industries', email: 'c@example.com', useCases: ['Demand control'] })).body;
  const r = await call('sales', 'POST', `/leads/${lead._id}/convert`, {});
  assert.equal(r.status, 200);
  assert.equal(r.body.account.name, 'Convert Industries');
  assert.equal(r.body.deal.stage, 'discovery');
  assert.equal(r.body.lead.status, 'converted');
  assert.equal((await call('sales', 'POST', `/leads/${lead._id}/convert`, {})).status, 400);
});

test('deal values: one-time, MRR and first-year are computed from line items', async () => {
  const r = await call('sales', 'POST', '/deals', {
    name: 'Calc test',
    items: [
      { name: 'Gateway', type: 'device', quantity: 2, unitPrice: 10000, billingCycle: 'one_time' },
      { name: 'Cloud', type: 'subscription', quantity: 10, unitPrice: 1200, billingCycle: 'yearly', discountPct: 50 },
    ],
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.oneTimeValue, 20000);
  assert.equal(r.body.mrr, 500);
  assert.equal(r.body.firstYearValue, 26000);
  assert.equal(r.body.probability, 10);
});

test('winning a deal opens subscriptions and requires a reason to lose', async () => {
  const acc = (await call('sales', 'POST', '/accounts', { name: 'Winner Ltd' })).body;
  const deal = (await call('sales', 'POST', '/deals', { name: 'Win me', account: acc._id, items: [{ name: 'Cloud Pro', type: 'subscription', quantity: 5, unitPrice: 7200, billingCycle: 'yearly' }] })).body;
  assert.equal((await call('sales', 'PATCH', `/deals/${deal._id}/stage`, { stage: 'lost' })).status, 400);
  const won = await call('sales', 'PATCH', `/deals/${deal._id}/stage`, { stage: 'won' });
  assert.equal(won.body.stage, 'won');
  const subs = await Subscription.find({ deal: deal._id });
  assert.equal(subs.length, 1);
  assert.equal(subs[0].mrr, 3000);
  const account = (await call('sales', 'GET', `/accounts/${acc._id}`)).body;
  assert.equal(account.type, 'customer');
});

test('stage cannot be changed through the generic update', async () => {
  const deal = (await call('sales', 'POST', '/deals', { name: 'Sneaky' })).body;
  const r = await call('sales', 'PATCH', `/deals/${deal._id}`, { stage: 'won', nextStep: 'x' });
  assert.equal(r.body.stage, 'discovery');
  assert.equal(r.body.nextStep, 'x');
});

test('dashboard returns KPIs for each role', async () => {
  for (const role of ['director', 'bdm', 'sales', 'marketing']) {
    const r = await call(role, 'GET', '/dashboard');
    assert.equal(r.status, 200, role);
    assert.ok(r.body.kpis && Array.isArray(r.body.pipeline));
  }
});

test('companies: switcher scopes records, and access is limited per user', async () => {
  const cos = (await call('director', 'GET', '/companies')).body.data;
  assert.equal(cos.length, 4);
  const oneiq = cos.find((c) => c.name === 'OneIQ');
  const kabani = cos.find((c) => c.name === 'Kabani Tech');
  const prev = harmonicaId;
  harmonicaId = oneiq._id;
  const products = (await call('director', 'GET', '/products?limit=100')).body.data;
  assert.ok(products.length && products.every((p) => p.firm._id === oneiq._id));
  const board = (await call('director', 'GET', '/deals/board')).body;
  assert.deepEqual(board.columns.map((c) => c.key), ['new', 'needs_call', 'demo', 'pilot', 'quote', 'decision', 'won', 'lost']);
  // sales (Harmonica only) cannot open OneIQ
  assert.equal((await call('sales', 'GET', '/leads')).status, 403);
  // a deal cannot use another company's stage
  const deal = (await call('director', 'POST', '/deals', { name: 'OneIQ deal' })).body;
  assert.equal(deal.stage, 'new');
  assert.equal((await call('director', 'PATCH', `/deals/${deal._id}/stage`, { stage: 'site_survey' })).status, 400);
  harmonicaId = kabani._id;
  assert.equal((await call('director', 'GET', `/deals/${deal._id}`)).status, 404);
  harmonicaId = 'all';
  assert.equal((await call('director', 'POST', '/leads', { firstName: 'No firm' })).status, 400);
  const all = (await call('director', 'GET', '/products?limit=500')).body;
  assert.ok(all.total > products.length);
  harmonicaId = prev;
});

test('companies carry business profiles and personas', async () => {
  const cos = (await call('director', 'GET', '/companies')).body.data;
  assert.equal(cos.length, 4);
  for (const c of cos) {
    assert.ok(c.profile?.summary, `${c.name} profile`);
    assert.ok(c.profile?.personas?.length >= 4, `${c.name} personas`);
    assert.ok(c.profile?.qualification?.length >= 4, `${c.name} qualification questions`);
  }
  const et = cos.find((c) => c.shortName === 'Eventribe');
  assert.ok(et.profile.personas.some((p) => p.audience === 'user'), 'Eventribe models attendees too');
});

test('a returning customer is recognised, owned by the account owner and called within 2 hours', async () => {
  const contact = (await call('director', 'GET', '/contacts?q=Malabar&limit=50')).body.data
    ?? (await call('director', 'GET', '/contacts?limit=100')).body.data;
  const known = (await call('director', 'GET', '/contacts?limit=200')).body.data.find((c) => c.account?.name === 'Lakeview Mall');
  assert.ok(known && contact, 'a Lakeview Mall contact exists');
  const check = await call('bdm', 'POST', '/leads/check', { email: known.email });
  assert.equal(check.status, 200);
  assert.equal(check.body.existing?.account?.name, 'Lakeview Mall');

  const r = await call('bdm', 'POST', '/leads', { firstName: 'Repeat', lastName: 'Buyer', email: known.email.toUpperCase(), source: 'website', company: 'Lakeview Mall' });
  assert.equal(r.status, 201);
  assert.equal(r.body.returning, true);
  assert.ok(r.body.score >= 60);
  assert.ok(r.body.existingAccount);
  const tasks = (await call('director', 'GET', `/activities?lead=${r.body._id}`)).body.data;
  assert.ok(tasks.some((t) => t.priority === 'high' && /Returning customer/.test(t.subject)));

  // The flag cannot be set or cleared from a request body.
  const edited = (await call('bdm', 'PATCH', `/leads/${r.body._id}`, { returning: false, notes: 'x' })).body;
  assert.equal(edited.returning, true);
  const sneaky = (await call('bdm', 'POST', '/leads', { firstName: 'New', email: 'brand-new@example.org', returning: true, source: 'website' })).body;
  assert.equal(sneaky.returning, false);

  const dup = await call('bdm', 'POST', '/leads', { firstName: 'Repeat', email: known.email, source: 'website' });
  assert.equal(String(dup.body.duplicateOf?._id ?? dup.body.duplicateOf), String(r.body._id));

  const radar = (await call('director', 'GET', '/attention')).body;
  const returning = radar.sections.find((s) => s.key === 'returning');
  assert.ok(returning.items.some((i) => String(i.id) === String(r.body._id)));
});

test('radar is scoped: sales sees only their own items', async () => {
  const mine = (await call('sales', 'GET', '/attention')).body;
  const all = (await call('director', 'GET', '/attention')).body;
  assert.ok(mine.total <= all.total);
  const me = (await call('sales', 'GET', '/auth/me')).body.user;
  for (const s of mine.sections.filter((x) => x.key !== 'unassigned')) {
    for (const i of s.items) assert.equal(String(i.owner?._id ?? i.owner), String(me._id), `${s.key} item owned by me`);
  }
});

test('account tiers and group relationship with cross-sell gaps', async () => {
  harmonicaId = 'all';
  try {
    const acc = (await call('director', 'GET', '/accounts?limit=100')).body.data.find((a) => a.name === 'Malabar Cold Chain Pvt Ltd');
    assert.equal(acc.tier, 'group', 'bought from two companies');
    assert.equal(acc.wonDeals, 2);
    const rel = (await call('director', 'GET', `/accounts/${acc._id}/relationship`)).body;
    assert.equal(rel.rows.length, 4);
    assert.ok(rel.crossSell.some((c) => c.shortName === 'Eventribe'));
  } finally {
    const cos = (await call('director', 'GET', '/companies')).body.data;
    harmonicaId = cos.find((c) => c.shortName === 'Harmonica')._id;
  }
});

test('a second won deal with one company makes a repeat customer', async () => {
  const acc = (await call('director', 'POST', '/accounts', { name: 'Twice Ltd' })).body;
  for (const name of ['One', 'Two']) {
    const d = (await call('director', 'POST', '/deals', { name, account: acc._id })).body;
    const won = await call('director', 'PATCH', `/deals/${d._id}/stage`, { stage: 'won' });
    assert.equal(won.status, 200);
  }
  assert.equal((await call('director', 'GET', `/accounts/${acc._id}`)).body.tier, 'repeat');
});

test('radar shows the care rules, stale leads and cross-sell chances', async () => {
  harmonicaId = 'all';
  try {
    const radar = (await call('director', 'GET', '/attention')).body;
    assert.ok(radar.careRules.length >= 5);
    for (const key of ['returning', 'unassigned', 'untouched', 'stale_leads', 'no_followup', 'overdue_deals', 'stale_deals', 'renewals', 'quiet_customers', 'cross_sell']) {
      assert.ok(radar.sections.some((s) => s.key === key), key);
    }
  } finally {
    const cos = (await call('director', 'GET', '/companies')).body.data;
    harmonicaId = cos.find((c) => c.shortName === 'Harmonica')._id;
  }
});

test('each company has its own set-up: fields carry from lead to deal, and won deals get an after-sale track', async () => {
  const cos = (await call('director', 'GET', '/companies')).body.data;
  const kabani = cos.find((c) => c.name === 'Kabani Tech');
  const oneiq = cos.find((c) => c.name === 'OneIQ');
  assert.equal(kabani.terms.deal, 'Project');
  assert.ok(kabani.fields.lead.some((f) => f.key === 'ideaStage'));
  assert.ok(oneiq.fields.lead.some((f) => f.key === 'wageCycle'));
  assert.ok(kabani.leadSources.includes('incubator'));
  const prev = harmonicaId;
  harmonicaId = oneiq._id;
  try {
    const lead = (await call('director', 'POST', '/leads', { firstName: 'Wage', company: 'Bend & Cut Works', source: 'field_visit',
      details: { track: 'HR & payroll (MSME)', employees: 30, wageCycle: ['Daily'], device: 'Fingerprint', currentMethod: 'Paper register' } })).body;
    assert.equal(lead.details.track, 'HR & payroll (MSME)');
    const conv = (await call('director', 'POST', `/leads/${lead._id}/convert`, { createDeal: true })).body;
    assert.equal(conv.deal.stage, 'new', 'first OneIQ stage');
    assert.equal(conv.deal.details.track, 'HR & payroll (MSME)');
    assert.equal(conv.deal.details.employees, 30);
    assert.equal(conv.deal.details.currentMethod, undefined, 'only fields the deal asks for');

    // After-sale track starts at the first step when won, and moves step by step.
    assert.equal((await call('director', 'PATCH', `/deals/${conv.deal._id}/delivery`, { stage: 'device' })).status, 400, 'not won yet');
    await call('director', 'PATCH', `/deals/${conv.deal._id}/stage`, { stage: 'won' });
    let deal = (await call('director', 'GET', `/deals/${conv.deal._id}`)).body;
    assert.equal(deal.delivery.stage, 'setup');
    deal = (await call('director', 'PATCH', `/deals/${conv.deal._id}/delivery`, { stage: 'first_payroll' })).body;
    assert.equal(deal.delivery.stage, 'first_payroll');
    assert.equal((await call('director', 'PATCH', `/deals/${conv.deal._id}/delivery`, { stage: 'site_survey' })).status, 400);
  } finally {
    harmonicaId = prev;
  }
});

test('an older database gets the new pipelines, with deals and personas moved to the new keys', async () => {
  const ev = await Company.findOne({ name: 'Eventribe' });
  const kb = await Company.findOne({ name: 'Kabani Tech' });
  // Pretend this is the earlier set-up.
  await Company.updateOne({ _id: ev._id }, { $set: { setupVersion: 0, pipeline: [{ key: 'lead', label: 'New host lead' }, { key: 'onboarding', label: 'Onboarding' }, { key: 'first_event', label: 'First event live' }] } });
  await Company.updateOne({ _id: kb._id }, { $set: { setupVersion: 0, 'profile.version': 2, 'profile.summary': 'old' } });
  const old = await Deal.collection.insertOne({ firm: ev._id, name: 'Old event deal', stage: 'first_event', persona: 'workshop_host', details: {}, items: [] });
  const oldLead = await Lead.collection.insertOne({ firm: kb._id, firstName: 'Old', persona: 'hardware_founder', status: 'new', details: {} });
  await syncCompanies({ Company, Product, Deal, Lead });
  const ev2 = await Company.findById(ev._id).lean();
  assert.ok(ev2.pipeline.some((s) => s.key === 'selling'));
  assert.equal(ev2.setupVersion > 0, true);
  const d = await Deal.findById(old.insertedId).lean();
  assert.equal(d.stage, 'published');
  assert.equal(d.persona, 'independent_organiser');
  assert.equal((await Lead.findById(oldLead.insertedId).lean()).persona, 'startup_founder');
  const kb2 = await Company.findById(kb._id).lean();
  assert.notEqual(kb2.profile.summary, 'old', 'rewritten profile replaces the old one once');
  // A second run changes nothing an editor did afterwards.
  await Company.updateOne({ _id: kb._id }, { $set: { 'profile.summary': 'Edited after upgrade' } });
  await syncCompanies({ Company, Product, Deal, Lead });
  assert.equal((await Company.findById(kb._id).lean()).profile.summary, 'Edited after upgrade');
});

test('call scripts: starters per company, minor and major versions, one live version, publish rights', async () => {
  const cos = (await call('director', 'GET', '/companies')).body.data;
  const oneiq = cos.find((c) => c.name === 'OneIQ');
  const list = (await call('director', 'GET', '/scripts', null)).body.data;
  assert.ok(list.length >= 1);
  const saved = harmonicaId;
  harmonicaId = oneiq._id;
  try {
    const mine = (await call('director', 'GET', '/scripts')).body.data;
    assert.ok(mine.length >= 3 && mine.every((s) => s.status === 'live' && s.version === '1.0'));
    const msme = mine.find((s) => s.title.startsWith('MSME'));
    assert.ok(msme.products.length >= 2, 'linked to product variants');

    // A OneIQ MSME lead gets the MSME script first.
    const lead = (await call('director', 'POST', '/leads', { firstName: 'Script', company: 'Script Test Works', persona: 'msme_owner' })).body;
    const sug = (await call('director', 'GET', `/scripts/suggest?lead=${lead._id}`)).body;
    assert.equal(sug.data[0].title, msme.title);

    // Live versions cannot be edited in place.
    assert.equal((await call('director', 'PATCH', `/scripts/${msme._id}`, { summary: 'x' })).status, 400);
    // Sales can suggest a minor version but not publish it.
    const v11 = await call('sales3', 'POST', `/scripts/${msme._id}/versions`, { bump: 'minor', changeNote: 'Shorter opening' });
    assert.equal(v11.status, 201);
    assert.equal(v11.body.version, '1.1');
    assert.equal(v11.body.status, 'draft');
    assert.equal(v11.body.sections.length, msme.sections.length, 'content carried over');
    assert.equal((await call('sales3', 'POST', `/scripts/${v11.body._id}/publish`)).status, 403);
    assert.equal((await call('director', 'PATCH', `/scripts/${v11.body._id}`, { summary: 'Edited draft' })).body.summary, 'Edited draft');
    let row = (await call('director', 'GET', '/scripts')).body.data.find((s) => String(s.family) === String(msme.family));
    assert.equal(row.version, '1.0');
    assert.equal(row.draft.version, '1.1');

    assert.equal((await call('director', 'POST', `/scripts/${v11.body._id}/publish`)).status, 200);
    const v2 = (await call('director', 'POST', `/scripts/${msme._id}/versions`, { bump: 'major', title: 'MSME payroll call v2', publish: true })).body;
    assert.equal(v2.version, '2.0');
    const versions = (await call('director', 'GET', `/scripts/${v2._id}/versions`)).body.data;
    assert.deepEqual(versions.map((v) => `${v.version}:${v.status}`), ['2.0:live', '1.1:retired', '1.0:retired']);
    row = (await call('director', 'GET', '/scripts')).body.data.find((s) => String(s.family) === String(msme.family));
    assert.equal(row.version, '2.0');
    assert.equal(row.versionCount, 3);

    // A brand-new script for one product.
    const created = await call('marketing', 'POST', '/scripts', { title: 'Device-only upsell', purpose: 'follow_up', products: [msme.products[0]._id], publish: true });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, 'live');
    assert.equal((await call('sales3', 'DELETE', `/scripts/${created.body._id}`)).status, 400, 'live versions are not deleted');
  } finally {
    harmonicaId = saved;
  }
});

test('sample data: ten customers load once, show the full journey, and remove cleanly', async () => {
  const leadsBefore = await Lead.countDocuments();
  assert.equal((await call('sales', 'POST', '/sample-data')).status, 403);
  const r = await call('director', 'POST', '/sample-data');
  assert.equal(r.status, 200);
  assert.equal(r.body.loaded, 10);
  assert.equal(await Lead.countDocuments({ tags: 'sample' }), 10);
  const won = await Deal.find({ tags: 'sample', stage: 'won' }).lean();
  assert.equal(won.length, 3);
  assert.ok(won.every((d) => d.delivery?.stage));
  assert.ok((await Deal.countDocuments({ tags: 'sample' })) === 7);
  assert.equal((await call('director', 'POST', '/sample-data')).body.skipped, true);
  const del = await call('director', 'DELETE', '/sample-data');
  assert.equal(del.body.leads, 10);
  assert.equal(await Lead.countDocuments(), leadsBefore);
  assert.equal(await Deal.countDocuments({ tags: 'sample' }), 0);
});

test('import: contacts are matched or created with accounts; leads get the returning-customer check; dry run saves nothing', async () => {
  const rows = [
    { firstName: 'Imani', lastName: 'Kurian', email: 'imani@importco.test', phone: '+91 90000 55501', company: 'ImportCo Fabricators', decisionRole: 'Decision maker', tags: 'expo; 2026' },
    { fullName: 'Joseph Mathew', email: 'joseph@importco.test', company: 'importco fabricators', decisionRole: 'Engineer' },
    { firstName: 'Imani', email: 'IMANI@importco.test' },
    { lastName: 'Nofirst', email: 'x@importco.test' },
    { firstName: 'Bad', email: 'not-an-email' },
  ];
  const dry = (await call('director', 'POST', '/import/contacts', { rows, dryRun: true })).body;
  assert.equal(dry.created, 2);
  assert.equal(dry.accountsCreated, 1);
  assert.equal(dry.failed, 2);
  assert.equal(await mongoose.connection.db.collection('contacts').countDocuments({ email: /importco/ }), 0);

  const real = (await call('director', 'POST', '/import/contacts', { rows })).body;
  assert.equal(real.created, 2);
  const people = await mongoose.connection.db.collection('contacts').find({ email: /importco/ }).toArray();
  assert.equal(people.length, 2);
  assert.equal(String(people[0].account), String(people[1].account), 'one account for both');
  assert.equal(people.find((p) => p.firstName === 'Imani').decisionRole, 'economic_buyer');
  assert.deepEqual(people.find((p) => p.firstName === 'Imani').tags, ['expo', '2026', 'imported']);
  // Skip mode leaves existing people alone; no new accounts when that is switched off.
  const skip = (await call('director', 'POST', '/import/contacts', { rows: [{ firstName: 'Imani', email: 'imani@importco.test', department: 'Ops' }, { firstName: 'Lone', email: 'lone@importco.test', company: 'Brand New Co Ltd' }], onExisting: 'skip', createAccounts: false })).body;
  assert.equal(skip.unchanged, 1);
  assert.equal(skip.accountsCreated, 0);
  assert.equal((await mongoose.connection.db.collection('accounts').countDocuments({ name: 'Brand New Co Ltd' })), 0);

  // Importing the same file again creates nobody; new details fill empty fields.
  const again = (await call('director', 'POST', '/import/contacts', { rows: [{ firstName: 'Imani', email: 'imani@importco.test', title: 'MD' }] })).body;
  assert.equal(again.created, 0);
  assert.equal(again.updated, 1);
  // A sales executive cannot change a contact owned by someone outside their team.
  const blocked = (await call('sales', 'POST', '/import/contacts', { rows: [{ firstName: 'Imani', email: 'imani@importco.test', linkedin: 'x' }] })).body;
  assert.equal(blocked.unchanged, 1);

  // Sales cannot import contacts for other owners.
  const own = (await call('sales', 'POST', '/import/contacts', { rows: [{ firstName: 'Own', email: 'own@importco.test', ownerEmail: 'director@harmonica.local' }] })).body;
  assert.equal(own.created, 1);

  // Leads: a contact whose company has bought comes back as a returning customer; a repeat is skipped.
  await mongoose.connection.db.collection('accounts').updateOne({ _id: people[0].account }, { $set: { type: 'customer', wonDeals: 1 } });
  const leadRows = [
    { firstName: 'Imani', email: 'imani@importco.test', source: 'Expo / trade show', interestedIn: 'Energy monitoring; Demand control' },
    { firstName: 'Brand', lastName: 'New', email: 'new@leadimport.test', source: 'Nowhere' },
  ];
  const r1 = (await call('director', 'POST', '/import/leads', { rows: leadRows, firm: harmonicaId, source: 'expo' })).body;
  assert.equal(r1.created, 2);
  assert.equal(r1.returning, 1);
  const lead = await Lead.findOne({ email: 'imani@importco.test' }).lean();
  assert.equal(lead.returning, true);
  assert.equal(lead.source, 'expo');
  assert.deepEqual(lead.useCases, ['Energy monitoring', 'Demand control']);
  assert.equal((await Lead.findOne({ email: 'new@leadimport.test' }).lean()).source, 'expo', 'unknown source falls back to the chosen one');
  const r2 = (await call('director', 'POST', '/import/leads', { rows: leadRows, firm: harmonicaId })).body;
  assert.equal(r2.created, 0);
  assert.equal(r2.duplicates, 2);
});

test('scheduled jobs endpoint needs the cron secret', async () => {
  const saved = process.env.CRON_SECRET;
  delete process.env.CRON_SECRET;
  assert.equal((await fetch(`${base}/cron/tick`)).status, 503);
  process.env.CRON_SECRET = 'test-cron';
  assert.equal((await fetch(`${base}/cron/tick`)).status, 401);
  const ok = await fetch(`${base}/cron/tick?tiers=false`, { headers: { Authorization: 'Bearer test-cron' } });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).ok, true);
  if (saved === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = saved;
});

test('install schedule: public link needs its key, saves dates and renamed points, team sees them', async () => {
  const { siteKey } = await import('../src/routes/installSchedule.js');
  const k = siteKey('ahalya');
  const pub = (method, query, body) => fetch(`${base}/public/schedule/ahalya${query}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  assert.equal((await pub('GET', '?k=wrong')).status, 403);
  assert.equal((await pub('GET', '')).status, 403);
  const open = await pub('GET', `?k=${k}`);
  assert.equal(open.status, 200);
  assert.equal((await open.json()).site.substations.length, 4);

  const body = { substation: 'asset', filledBy: { name: 'Site in-charge', phone: '9000000000' }, slots: [
    { meter: 'M3', date: '2027-01-05', time: '10:30', shutdown: true, note: 'Needs principal approval' },
    { meter: 'M4', name: 'Pharmacy Block A', date: '2027-01-05', time: '11:00' },
    { meter: 'M5', name: 'Pharmacy College 2', date: '', time: '' },
  ] };
  assert.equal((await pub('POST', `?k=${k}`, body)).status, 200);
  assert.equal((await pub('POST', `?k=${k}`, { ...body, slots: [{ meter: 'M99', date: '2027-01-05', time: '10:00' }] })).status, 400);
  assert.equal((await pub('POST', `?k=${k}`, { ...body, slots: [{ meter: 'M3', date: '5/1/27', time: '10:00' }] })).status, 400);
  assert.equal((await pub('POST', `?k=x`, body)).status, 403);

  assert.equal((await call('director', 'GET', '/install-schedule')).body.data[0].scheduled, 2);
  const view = await call('director', 'GET', '/install-schedule/ahalya');
  assert.equal(view.status, 200);
  assert.equal(view.body.nodes.length, 50);
  assert.ok(view.body.link.endsWith(k));
  const m3 = view.body.nodes.find((n) => n.substation === 'asset' && n.meter === 'M3');
  assert.equal(m3.slot.shutdown, true);
  assert.equal(m3.slot.filledBy.name, 'Site in-charge');
  assert.equal(view.body.nodes.find((n) => n.substation === 'asset' && n.meter === 'M4').slot.name, 'Pharmacy Block A');
  assert.equal(view.body.nodes.find((n) => n.substation === 'asset' && n.meter === 'M5').slot.name, '', 'unchanged name is not stored');
  assert.equal((await call('marketing', 'GET', '/install-schedule/ahalya')).status, 200);
});

// Keep last: it removes and re-adds a company.
test('company sync adds a missing company with its catalogue and profile, and deletes nothing', async () => {
  const before = await Company.countDocuments();
  const leadCount = await mongoose.connection.db.collection('leads').countDocuments();
  assert.deepEqual((await syncCompanies({ Company, Product, Deal, Lead })).created, []);
  const ev = await Company.findOne({ name: 'Eventribe' });
  await Product.deleteMany({ firm: ev._id });
  await Company.deleteOne({ _id: ev._id });
  const res = await syncCompanies({ Company, Product, Deal, Lead });
  assert.deepEqual(res.created, ['Eventribe']);
  assert.equal(await Company.countDocuments(), before);
  assert.equal(await mongoose.connection.db.collection('leads').countDocuments(), leadCount);
  const again = await Company.findOne({ name: 'Eventribe' });
  assert.ok((await Product.countDocuments({ firm: again._id })) > 0);
  for (const c of await Company.find()) assert.ok(c.profile?.personas?.length >= 3, `${c.name} has personas`);

  // An edited profile is kept; only missing sections are filled.
  const k = await Company.findOne({ name: 'Kabani Tech' });
  await Company.updateOne({ _id: k._id }, { $set: { 'profile.summary': 'Edited by the CEO', 'profile.qualification': [] } });
  await syncCompanies({ Company, Product, Deal, Lead });
  const k2 = await Company.findById(k._id).lean();
  assert.equal(k2.profile.summary, 'Edited by the CEO');
  assert.ok(k2.profile.qualification.length > 0);
});

test('simplified flow: a saved lead gets its account and contact; Start deal, Log call and the next-step task', async () => {
  const { migrateSimplifiedFlow } = await import('../src/services/salesFlow.js');
  const { Campaign, Automation, Activity, Contact, Account } = await import('../src/models/index.js');
  // Old data moves onto the new statuses, and stages get their checklists.
  const old = { _id: new mongoose.Types.ObjectId() };
  await mongoose.connection.db.collection('leads').insertOne({ ...old, firstName: 'Nora', status: 'nurturing', source: 'website', firm: new mongoose.Types.ObjectId(harmonicaId), tags: [] });
  await migrateSimplifiedFlow({ Campaign, Automation });
  const moved = await Lead.findById(old._id).lean();
  assert.equal(moved.status, 'contacted');
  assert.ok(moved.contact, 'old leads are linked to a contact');
  const co = await Company.findById(harmonicaId).lean();
  assert.ok(co.pipeline.find((s) => s.key === 'proposal').checklist.some((c) => c.auto === 'email_attachment'));
  assert.ok(co.useCases.includes('Vibration monitoring'));

  // Saving a lead finds or creates the company (account) and the person (contact).
  const l1 = (await call('bdm', 'POST', '/leads', { firstName: 'Ravi', lastName: 'Menon', company: 'Flowline Pumps Pvt Ltd', email: 'ravi@flowline.test', phone: '+91 98470 11122', source: 'website' })).body;
  assert.ok(l1.account?._id && l1.contact?._id);
  assert.equal(l1.returning, false, 'a prospect is not a returning customer');
  const acc = await Account.findById(l1.account._id).lean();
  assert.equal(acc.name, 'Flowline Pumps Pvt Ltd');
  assert.equal(acc.type, 'prospect');
  // The same person enquiring for another company in the group reuses the contact.
  const l2 = (await call('bdm', 'POST', '/leads', { firstName: 'Ravi', email: 'RAVI@flowline.test', company: 'Flowline Pumps Pvt Ltd', source: 'website', firm: harmonicaId })).body;
  assert.equal(String(l2.contact._id), String(l1.contact._id));
  assert.equal(await Contact.countDocuments({ email: 'ravi@flowline.test' }), 1);
  // A person with no company is a contact without an account.
  const solo = (await call('bdm', 'POST', '/leads', { firstName: 'Solo', email: 'solo@person.test', source: 'website' })).body;
  assert.ok(solo.contact && !solo.account);

  // Log call: speaking to a new lead makes it Contacted, and the next step becomes the one open task.
  const c1 = await call('bdm', 'POST', '/calls', { lead: l1._id, outcome: 'connected', notes: 'Needs vibration on 12 pumps', nextStep: 'Send brochure', nextStepAt: new Date(Date.now() + 86_400_000).toISOString() });
  assert.equal(c1.status, 201, JSON.stringify(c1.body));
  assert.equal(c1.body.lead.status, 'contacted');
  await call('bdm', 'POST', '/calls', { lead: l1._id, outcome: 'call_back', nextStepAt: new Date(Date.now() + 3 * 86_400_000).toISOString() });
  const open = await Activity.find({ lead: l1._id, role: 'next_step', done: false }).lean();
  assert.equal(open.length, 1, 'exactly one open next step');
  assert.equal((await Activity.countDocuments({ lead: l1._id, type: 'call', done: true })), 2);

  // Start deal: the deal opens at the first stage with the lead's account and contact, and a dated next step.
  const conv = (await call('bdm', 'POST', `/leads/${l1._id}/convert`, {})).body;
  assert.equal(conv.deal.stage, 'discovery');
  assert.equal(String(conv.deal.account), String(l1.account._id));
  assert.equal(String(conv.deal.contact), String(l1.contact._id));
  assert.ok(conv.deal.nextStepAt);
  assert.equal(await Activity.countDocuments({ lead: l1._id, role: 'next_step', done: false, deal: null }), 0, 'the lead task closed');
  assert.equal(await Activity.countDocuments({ deal: conv.deal._id, role: 'next_step', done: false }), 1);
  const dealId = conv.deal._id;

  // Board shows the open leads lane (the converted lead is gone from it) and the deal.
  const board = (await call('bdm', 'GET', '/deals/board')).body;
  assert.ok(board.leads.some((x) => String(x._id) === String(l2._id)));
  assert.ok(!board.leads.some((x) => String(x._id) === String(l1._id)));

  // Log call on the deal: ticks checklist items and skips straight from Site survey to Proposal sent.
  await call('bdm', 'PATCH', `/deals/${dealId}/stage`, { stage: 'site_survey' });
  const c2 = await call('bdm', 'POST', '/calls', { deal: dealId, type: 'site_visit', notes: 'Saw 3 panels', checks: ['visited', 'points'], stage: 'proposal', nextStep: 'Proposal review call', nextStepAt: new Date(Date.now() + 2 * 86_400_000).toISOString() });
  assert.equal(c2.status, 201, JSON.stringify(c2.body));
  let deal = await Deal.findById(dealId).lean();
  assert.equal(deal.stage, 'proposal');
  assert.ok(deal.checks.site_survey.visited && deal.checks.site_survey.points);
  assert.equal(deal.nextStep, 'Proposal review call');
  const bad = await call('bdm', 'PATCH', `/deals/${dealId}/checks`, { stage: 'proposal', item: 'nope', done: true });
  assert.equal(bad.status, 400);

  // Email with the proposal PDF attached, from the deal: sent, in the conversation, and it ticks "Proposal emailed".
  const pdf = Buffer.from('%PDF-1.4 test proposal').toString('base64');
  const up = await call('bdm', 'POST', '/messages/attachments', { name: 'Flowline proposal.pdf', type: 'application/pdf', data: pdf, deal: dealId });
  assert.equal(up.status, 201, JSON.stringify(up.body));
  const big = await call('bdm', 'POST', '/messages/attachments', { name: 'big.pdf', data: Buffer.alloc(3 * 1024 * 1024 + 10).toString('base64') });
  assert.equal(big.status, 400);
  const sent = await call('bdm', 'POST', '/messages', { channel: 'email', to: 'ravi@flowline.test', subject: 'Proposal', body: 'Please find our proposal attached.', deal: dealId, attachments: [up.body._id] });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal(sent.body.status, 'sent');
  assert.equal(sent.body.attachments[0].name, 'Flowline proposal.pdf');
  deal = await Deal.findById(dealId).lean();
  assert.ok(deal.checks.proposal?.sent, 'proposal emailed is ticked by the CRM');
  // A reply logged by hand, and one arriving by WhatsApp webhook, both land in the conversation.
  await call('bdm', 'POST', '/messages', { channel: 'email', direction: 'inbound', to: 'ravi@flowline.test', body: 'Thanks, reviewing with our MD.', deal: dealId });
  process.env.INBOUND_WEBHOOK_TOKEN = 'tok';
  const hook = await fetch(`${base}/integrations/webhooks/whatsapp?token=tok`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from: '919847011122', id: 'wamid.1', type: 'text', text: { body: 'Can we meet Friday?' } }] } }] }] }),
  });
  assert.equal((await hook.json()).matched, true);
  const convo = (await call('bdm', 'GET', `/messages/conversation?deal=${dealId}`)).body;
  assert.deepEqual(convo.data.map((m) => m.direction), ['outbound', 'inbound', 'inbound']);
  assert.equal(convo.data[2].body, 'Can we meet Friday?');
  const file = await fetch(`${base}/messages/attachments/${up.body._id}`, { headers: { Authorization: `Bearer ${tokens.bdm}` } });
  assert.equal(Buffer.from(await file.arrayBuffer()).toString(), '%PDF-1.4 test proposal');

  // Won: the deal needs no next step any more.
  await call('bdm', 'PATCH', `/deals/${dealId}/stage`, { stage: 'won' });
  assert.equal(await Activity.countDocuments({ deal: dealId, role: 'next_step', done: false }), 0);
  // Reopening a lost deal is allowed.
  const d2 = (await call('bdm', 'POST', `/leads/${l2._id}/convert`, {})).body.deal;
  await call('bdm', 'PATCH', `/deals/${d2._id}/stage`, { stage: 'lost', lostReason: 'Went silent' });
  const reopened = await call('bdm', 'PATCH', `/deals/${d2._id}/stage`, { stage: 'discovery' });
  assert.equal(reopened.body.stage, 'discovery');
});

test('my day: overdue, today and upcoming never overlap', async () => {
  const soon = new Date(Date.now() + 60_000);
  const later = new Date(Date.now() + 3 * 86_400_000);
  const past = new Date(Date.now() - 3_600_000);
  const mk = (subject, dueAt) => call('bdm', 'POST', '/activities', { type: 'task', subject, dueAt });
  await mk('TZ past', past); await mk('TZ soon', soon); await mk('TZ later', later);
  const get = async (due) => (await call('bdm', 'GET', `/activities?due=${due}&tzOffset=-330&limit=500&q=TZ`)).body.data.map((a) => a.subject);
  const [o, t, u] = [await get('overdue'), await get('today'), await get('upcoming')];
  assert.ok(o.includes('TZ past') && !t.includes('TZ past') && !u.includes('TZ past'));
  assert.ok(!o.includes('TZ later') && !t.includes('TZ later') && u.includes('TZ later'));
  assert.ok(!o.includes('TZ soon'));
});

test('hand a call up the team: it lands in their day, and missed calls are escalated', async () => {
  const { Activity, Notification, User } = await import('../src/models/index.js');
  const { runEscalations } = await import('../src/services/handoffs.js');
  for (const [role, email] of [['tech', 'tech@harmonica.local'], ['cto', 'cto@harmonica.local']]) {
    tokens[role] = (await call(null, 'POST', '/auth/login', { email, password: 'Harmonica@123' })).body.token;
  }
  const tech = await User.findOne({ email: 'tech@harmonica.local' }).lean();
  const cto = await User.findOne({ email: 'cto@harmonica.local' }).lean();
  const bdm = await User.findOne({ email: 'bdm@harmonica.local' }).lean();
  const director = await User.findOne({ email: 'director@harmonica.local' }).lean();

  // Who sales can hand a call to: their own managers come first.
  const people = (await call('sales', 'GET', '/team/people')).body.data;
  assert.equal(people[0].relation, 'me');
  assert.equal(people[1].name, 'Rahul Nair');
  assert.equal(people[1].relation, 'manager');
  assert.ok(people.some((p) => p._id === String(tech._id) && p.relation === 'technical'));

  // Sales spoke first; the customer asked for a technical call back.
  const lead = (await call('bdm', 'POST', '/leads', { firstName: 'Kiran', company: 'Handoff Polymers', phone: '+91 90000 22222', source: 'cold_call' })).body;
  const before = await call('tech', 'GET', `/leads/${lead._id}`);
  assert.equal(before.status, 404, 'the engineer cannot see a lead they are not on');
  const when = new Date(Date.now() + 86_400_000).toISOString();
  const r = await call('bdm', 'POST', '/calls', { lead: lead._id, outcome: 'connected', notes: 'Wants a technical call on VFD failures', nextStep: 'Technical call on VFD failures', nextStepAt: when, nextStepBy: String(tech._id), handoffNote: 'Six VFDs trip weekly' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const task = await Activity.findOne({ lead: lead._id, role: 'next_step', done: false }).lean();
  assert.equal(String(task.owner), String(tech._id));
  assert.equal(task.handoff, true);
  assert.equal(String(task.requestedBy), String(bdm._id));
  assert.equal(task.notes, 'Six VFDs trip weekly');
  assert.equal(await Notification.countDocuments({ user: tech._id, kind: 'handoff' }), 1);
  // The engineer can now open the lead, sees the call in Upcoming, and the BDM sees it under "asked of others".
  assert.equal((await call('tech', 'GET', `/leads/${lead._id}`)).status, 200);
  const up = (await call('tech', 'GET', '/activities?due=upcoming&limit=200')).body.data;
  assert.ok(up.some((a) => a._id === String(task._id) && a.requestedBy?.name === 'Rahul Nair'));
  const asked = (await call('bdm', 'GET', '/activities?asked=me')).body.data;
  assert.deepEqual(asked.map((a) => a._id), [String(task._id)]);
  // Editing the lead without saying who calls keeps the call with the engineer.
  await call('bdm', 'PATCH', `/leads/${lead._id}`, { nextFollowUpAt: new Date(Date.now() + 2 * 86_400_000).toISOString() });
  assert.equal(String((await Activity.findById(task._id).lean()).owner), String(tech._id));

  // Not made: 3 hours late tells the engineer and the BDM; 30 hours late tells their managers (CTO, director).
  await Activity.updateOne({ _id: task._id }, { dueAt: new Date(Date.now() - 3 * 3_600_000) });
  assert.equal((await runEscalations()).reminded, 1);
  assert.equal((await runEscalations()).reminded, 0, 'never twice');
  assert.equal(await Notification.countDocuments({ user: bdm._id, kind: 'handoff_late' }), 1);
  const radar = (await call('bdm', 'GET', '/attention')).body.sections.find((s) => s.key === 'handoffs_late');
  assert.equal(radar.count, 1);
  await Activity.updateOne({ _id: task._id }, { dueAt: new Date(Date.now() - 30 * 3_600_000) });
  assert.equal((await runEscalations()).escalated, 1);
  assert.equal(await Notification.countDocuments({ user: cto._id, kind: 'escalation' }), 1);
  assert.equal(await Notification.countDocuments({ user: director._id, kind: 'escalation' }), 1);
  const bell = (await call('cto', 'GET', '/notifications')).body;
  assert.ok(bell.unread >= 1 && /at risk/.test(bell.data[0].title));
  await call('cto', 'POST', '/notifications/read-all');
  assert.equal((await call('cto', 'GET', '/notifications')).body.unread, 0);

  // The engineer makes the call: the handed-over step closes, the BDM is told, and the next step goes back to the owner.
  const made = await call('tech', 'POST', '/calls', { lead: lead._id, outcome: 'connected', notes: 'Explained VFD monitoring; wants a site survey', nextStep: 'Book site survey', nextStepAt: when });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  assert.equal((await Activity.findById(task._id).lean()).done, true);
  assert.equal(await Notification.countDocuments({ user: bdm._id, kind: 'handoff_done' }), 1);
  const next = await Activity.findOne({ lead: lead._id, role: 'next_step', done: false }).lean();
  assert.equal(String(next.owner), String(bdm._id));
  assert.equal(next.handoff, false);

  // Team check for the director shows the engineer, with when they last used the CRM.
  const team = (await call('director', 'GET', '/team')).body.data;
  const row = team.find((t) => t.name === 'Priya Raman');
  assert.ok(row && row.lastSeenAt && row.roleLabel === 'Technical team');
  // A sales executive's team check only shows themselves.
  assert.deepEqual((await call('sales', 'GET', '/team')).body.data.map((t) => t.name), ['Vivek Krishnan']);
});

test('extra permissions let one person do more than their role, and only an admin or director sets them', async () => {
  const users = (await call('director', 'GET', '/users')).body.data;
  const neha = users.find((u) => u.email === 'marketing@harmonica.local');
  const lead = (await call('marketing', 'POST', '/leads', { firstName: 'Grant', company: 'Grant Works', email: 'g@example.com' })).body;
  assert.equal((await call('marketing', 'POST', `/leads/${lead._id}/convert`, {})).status, 403);
  // A BDM may not hand out permissions; marketing may not give itself any.
  assert.equal((await call('bdm', 'PATCH', `/users/${neha._id}`, { grants: ['start_deals'] })).status, 403);
  assert.equal((await call('director', 'PATCH', `/users/${neha._id}`, { grants: ['nonsense'] })).status, 400);
  const saved = await call('director', 'PATCH', `/users/${neha._id}`, { grants: ['start_deals', 'products'] });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.grants, ['start_deals', 'products']);
  assert.equal(saved.body.grantLog.at(-1).added.length, 2);
  const me = (await call('marketing', 'GET', '/auth/me')).body;
  assert.ok(me.permissions.leads.includes('convert') && me.permissions.deals.includes('update') && me.permissions.products.includes('delete'));
  assert.ok(me.permissions.leads.includes('delete'), 'the role keeps what it had');
  const conv = await call('marketing', 'POST', `/leads/${lead._id}/convert`, {});
  assert.equal(conv.status, 200);
  assert.equal((await call('marketing', 'PATCH', `/deals/${conv.body.deal._id}`, { probability: 40 })).status, 200);
  const bell = (await call('marketing', 'GET', '/notifications')).body.data;
  assert.ok(bell.some((n) => n.kind === 'access' && /start deals/.test(n.body)));
  // Scope grants widen what an 'own' role sees.
  const arjun = users.find((u) => u.email === 'sales3@harmonica.local');
  const before = (await call('sales3', 'GET', '/leads?limit=500')).body.total;
  await call('director', 'PATCH', `/users/${arjun._id}`, { grants: ['see_all'] });
  assert.ok((await call('sales3', 'GET', '/leads?limit=500')).body.total > before);
  assert.equal((await call('sales3', 'GET', '/auth/me')).body.role.scope, 'all');
  // Switched off again: back to the role alone.
  const off = await call('director', 'PATCH', `/users/${neha._id}`, { grants: [] });
  assert.deepEqual(off.body.grantLog.at(-1).removed, ['start_deals', 'products']);
  const other = (await call('marketing', 'POST', '/leads', { firstName: 'Grant2', company: 'Grant Two', email: 'g2@example.com' })).body;
  assert.equal((await call('marketing', 'POST', `/leads/${other._id}/convert`, {})).status, 403);
  await call('director', 'PATCH', `/users/${arjun._id}`, { grants: [] });
});
