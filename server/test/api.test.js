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
const { Message, Subscription } = await import('../src/models/index.js');

let server;
let base;
const tokens = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(role, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}) },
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
