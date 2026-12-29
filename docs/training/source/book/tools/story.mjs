// Drives the CRM through one worked example and saves screenshots for the training book.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = 'http://localhost:5100';
const OUT = 'C:/Users/Admin/harmonica-crm/docs/training/source/book/shots';
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);

const b = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const wait = (ms = 1200) => p.waitForTimeout(ms);

async function login(email) {
  await ctx.clearCookies();
  await p.goto(BASE + '/login');
  await p.evaluate(() => localStorage.clear());
  await p.goto(BASE + '/login');
  await p.fill('input[type=email]', email);
  await p.fill('input[type=password]', process.env.DEMO_PASSWORD);
  await p.press('input[type=password]', 'Enter');
  await wait(2500);
}
async function mark(loc) {
  await loc.first().evaluate((el) => { el.dataset.trainMark = '1'; el.style.outline = '3px solid #CC0000'; el.style.outlineOffset = '3px'; el.style.borderRadius = el.style.borderRadius || '8px'; });
}
async function unmark() {
  await p.evaluate(() => document.querySelectorAll('[data-train-mark]').forEach((el) => { el.style.outline = ''; delete el.dataset.trainMark; }));
}
async function shot(name, opts = {}) {
  await wait(opts.wait ?? 700);
  await p.screenshot({ path: `${OUT}/${name}.png`, clip: opts.clip, fullPage: !!opts.full });
  console.log('shot', name);
}
async function go(path) { await p.goto(BASE + path); await wait(2000); }
async function step(name, fn) {
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  try { await fn(); } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); }
  await unmark().catch(() => {});
}
async function api(method, path, body) {
  return p.evaluate(async ({ method, path, body }) => {
    const t = localStorage.getItem('token') || localStorage.getItem('crm_token') || Object.values(localStorage).find((v) => /^ey/.test(v));
    const r = await fetch('/api' + path, { method, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: body ? JSON.stringify(body) : undefined });
    return r.json();
  }, { method, path, body });
}

const S = JSON.parse(fs.existsSync('state.json') ? fs.readFileSync('state.json', 'utf8') : '{}');
const save = () => fs.writeFileSync('state.json', JSON.stringify(S, null, 2));

await step('01-login', async () => {
  await ctx.clearCookies(); await p.goto(BASE + '/login'); await p.evaluate(() => localStorage.clear()); await go('/login');
  await p.fill('input[type=email]', 'sales@harmonica.local');
  await shot('01-login');
});

await login('sales@harmonica.local');

await step('02-dashboard', async () => { await go('/'); await shot('02-dashboard'); });
await step('03-menu', async () => { await go('/'); await shot('03-menu', { clip: { x: 0, y: 0, width: 240, height: 900 } }); });
await step('04-myday', async () => {
  await go('/activities');
  await p.getByRole('button', { name: /^Overdue/ }).first().click().catch(() => p.getByText('Overdue').first().click());
  await shot('04-myday-overdue');
  await p.getByText('Upcoming').first().click(); await shot('04-myday-upcoming');
  await p.getByText('Needs attention').first().click(); await shot('04-myday-attention', { wait: 1500 });
});
await step('05-leads', async () => { await go('/leads'); await shot('05-leads'); });

await step('06-newlead', async () => {
  await go('/leads');
  await p.getByRole('button', { name: /New lead/i }).first().click(); await wait();
  const L = (label) => p.getByLabel(new RegExp('^' + label.replace(/[()/.]/g, (c) => '\\' + c) + '( \\*)?$')).first();
  const f = (label, v) => L(label).fill(v);
  await f('First name', 'Ravi'); await f('Last name', 'Menon'); await f('Job title', 'Maintenance Head');
  await f('Email', 'ravi.menon@flowlinepumps.example'); await f('Phone', '+91 98470 22334');
  await f('Company', 'Flowline Pumps Pvt Ltd'); await f('City', 'Kochi'); await f('State', 'Kerala');
  await L('Industry / domain').selectOption({ label: 'Manufacturing' }).catch(() => {});
  for (const u of ['Vibration monitoring', 'Energy monitoring']) await p.getByText(u, { exact: true }).first().click().catch(() => {});
  await L('Source').selectOption({ label: 'Website' }).catch(() => {});
  await L('Est. devices / points').fill('12').catch(() => {});
  await L('Notes').fill('Website form: wants vibration sensors on 12 cooling-water pumps and energy meters on the main panel. Two pump failures last year.').catch(() => {});
  await shot('06-newlead-form');
  await p.getByRole('dialog').evaluate((el) => el.scrollTo?.(0, 2000)).catch(() => {});
  await p.locator('form').first().evaluate((el) => { const s = el.closest('[class*=overflow]') || el; s.scrollTop = 600; }).catch(() => {});
  await shot('06-newlead-form-2');
  await p.getByRole('button', { name: /^(Save|Create)/ }).last().click(); await wait(2500);
  S.leadUrl = p.url(); save();
  await shot('07-lead-new');
});

await step('08-script', async () => {
  await go(new URL(S.leadUrl).pathname);
  await p.getByRole('button', { name: /Call script/ }).first().click(); await wait(1500);
  await shot('08-call-script');
  await p.keyboard.press('Escape'); await wait();
});

await step('09-logcall', async () => {
  await go(new URL(S.leadUrl).pathname);
  await p.getByPlaceholder(/What did the customer say/).fill('Spoke to Ravi. 12 cooling-water pumps, two bearing failures last year cost 9 days of downtime. Wants early warning. Also wants to see the main panel energy use. Plant head (Suresh) approves spend above 5 lakh. Asked for a visit next week.');
  await p.getByRole('button', { name: 'Qualified', exact: true }).last().click();
  await p.getByPlaceholder(/e.g. Call back/).fill('Fix the site survey date with Ravi');
  await p.getByRole('button', { name: 'In 3 days' }).click();
  await mark(p.getByPlaceholder(/What did the customer say/));
  await shot('09-logcall-filled');
  await unmark();
  await p.getByRole('button', { name: /^Save$/ }).last().click(); await wait(2500);
  await shot('10-lead-after-call');
  await p.mouse.wheel(0, 700); await shot('10-lead-history');
});

await step('11-startdeal', async () => {
  await go(new URL(S.leadUrl).pathname);
  await mark(p.getByRole('button', { name: /Start deal/ }));
  await shot('11-start-deal-button', { clip: { x: 272, y: 80, width: 1150, height: 160 } });
  await unmark();
  await p.getByRole('button', { name: /Start deal/ }).first().click(); await wait(2000);
  await shot('11-start-deal-dialog');
  await p.getByRole('button', { name: 'Start deal', exact: true }).last().click(); await wait(3000);
  S.dealUrl = p.url(); save();
  await shot('12-deal-discovery');
});

await step('13-pipeline', async () => { await go('/deals'); await shot('13-pipeline'); await p.getByRole('button', { name: /List/ }).first().click().catch(() => {}); await wait(1500); await shot('13-pipeline-list'); });

const dealPath = () => new URL(S.dealUrl).pathname;
async function logDeal({ text, ticks = [], stage, next, when = 'In 3 days', type, outcome }) {
  await go(dealPath());
  if (type) await p.getByRole('button', { name: type, exact: true }).first().click();
  if (outcome) await p.getByRole('button', { name: outcome, exact: true }).first().click();
  await p.getByPlaceholder(/What did the customer say/).fill(text);
  for (const t of ticks) await p.locator('label', { hasText: t }).first().locator('input[type=checkbox]').check().catch(async () => { await p.getByText(t, { exact: false }).first().click(); });
  if (stage) { const sel = p.locator('select').filter({ hasText: '(stay)' }).first(); const opts = await sel.locator('option').allTextContents(); const o = opts.find((x) => x.startsWith(stage)); if (o) await sel.selectOption({ label: o }); }
  if (next) { const n = p.getByPlaceholder(/e.g./).last(); await n.fill(''); await n.fill(next); }
  if (when) await p.getByRole('button', { name: when }).last().click();
}
async function saveCall() { await p.getByRole('button', { name: /^Save$/ }).last().click(); await wait(2500); }

await step('14-discovery', async () => {
  await logDeal({ type: 'Meeting', text: 'Video call with Ravi and the plant head Suresh. 12 pumps of 30 to 75 kW on the cooling-water line; main LT panel has 6 outgoing feeders. Budget is in this year\'s maintenance plan. Wi-Fi weak near the pump house, 4G is fine.', ticks: ['Problem and use case', 'Decision maker', 'Rough quantity', 'Site survey date'], stage: 'Site survey', next: 'Site survey at Flowline, Kalamassery, with Ravi', when: 'Next week' });
  await shot('14-discovery-logcall');
  await saveCall();
  await shot('15-deal-site-survey');
});

await step('16-survey', async () => {
  await logDeal({ type: 'Site visit', text: 'Visited the pump house and main panel. Photos taken. 12 pumps confirmed, plus 6 feeders on the LT panel. SLD collected from Ravi. Customer does not want a pilot: wants the full system before the summer peak.', ticks: ['Site visited', 'SLD or load list', 'Metering points', 'Survey summary'], stage: 'Proposal sent', next: 'Send the proposal PDF to Ravi and Suresh', when: 'Tomorrow' });
  await shot('16-survey-logcall');
  await saveCall();
  await shot('17-deal-proposal');
});

await step('18-quote', async () => {
  await go(dealPath());
  const sel = p.locator('select').filter({ hasText: 'Add a product or plan' }).first();
  await sel.scrollIntoViewIfNeeded();
  const opts = await sel.locator('option').allTextContents();
  console.log('products:', opts.join(' | '));
  for (const want of [/vibration/i, /gateway/i, /meter/i, /cloud|platform|plan/i, /install/i]) { const o = opts.find((x) => want.test(x)); if (o) { await sel.selectOption({ label: o }); await wait(400); } }
  const qty = p.locator('table input[type=number]');
  const n = await qty.count();
  const rows = await p.locator('table tbody tr').allTextContents();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const q = /vibration/i.test(r) ? 12 : /meter/i.test(r) ? 6 : /gateway/i.test(r) ? 2 : 1;
    await qty.nth(i * 3).fill(String(q)).catch(() => {});
  }
  const quoteSec = p.getByText('Quote: products & services').first();
  await quoteSec.scrollIntoViewIfNeeded(); await p.mouse.wheel(0, -120);
  await shot('18-quote-editing');
  await p.getByRole('button', { name: /Save quote/ }).click().catch(() => {}); await wait(2000);
  await quoteSec.scrollIntoViewIfNeeded(); await p.mouse.wheel(0, -120);
  await shot('18-quote-saved');
});

await step('19-email', async () => {
  // A small stand-in proposal PDF to attach.
  const pdfPath = 'C:/Users/Admin/crm-train-tools/Flowline_Proposal_v1.pdf';
  if (!fs.existsSync(pdfPath)) { const q = await ctx.newPage(); await q.setContent('<h1 style="font-family:sans-serif;color:#CC0000">Harmonica Energy</h1><h2 style="font-family:sans-serif">Proposal: Flowline Pumps Pvt Ltd</h2><p style="font-family:sans-serif">Training sample.</p>'); await q.pdf({ path: pdfPath }); await q.close(); }
  await go(dealPath());
  await p.getByRole('button', { name: 'Email / WhatsApp' }).first().click().catch(() => p.getByText('Email / WhatsApp').first().click()); await wait(1500);
  const subj = p.getByPlaceholder(/Subject/i); if (await subj.count()) await subj.first().fill('Proposal: vibration and energy monitoring for Flowline Pumps');
  const body = p.locator('textarea').first();
  await body.fill('Dear Ravi,\n\nThank you for the time at the site on Tuesday. Please find our proposal attached: vibration nodes on the 12 cooling-water pumps, energy meters on the 6 LT feeders, gateways, installation and the yearly platform plan.\n\nI will call you on Friday to go through it with Suresh.\n\nRegards,\nVivek Krishnan\nHarmonica Energy');
  await p.locator('input[type=file]').first().setInputFiles(pdfPath); await wait(1500);
  await shot('19-email-compose');
  await p.getByRole('button', { name: /^Send$/ }).last().click(); await wait(3000);
  await shot('20-email-sent');
});

await step('21-reply', async () => {
  await go(dealPath());
  await p.getByText('Email / WhatsApp').first().click(); await wait(1200);
  await p.getByRole('button', { name: /Log a reply/ }).first().click(); await wait(600);
  await p.locator('textarea').first().fill('Hi Vivek, received the proposal, thanks. Suresh wants to discuss the price of the platform plan and the payment terms. Can we speak on Friday at 11?\n\nRavi');
  await shot('21-log-reply');
  await p.getByRole('button', { name: /Save reply/ }).last().click(); await wait(2500);
  await shot('22-conversation');
});

await step('23-negotiation', async () => {
  await logDeal({ type: 'Call', outcome: 'Spoke to them', text: 'Call with Ravi and Suresh. They confirmed receipt. Asked for 10% off the platform plan and 50% advance, 50% on commissioning. Agreed 5% off and the payment split. PO expected next week.', ticks: ['Quote built', 'Customer confirmed'], stage: 'Negotiation', next: 'Collect the PO from Suresh', when: 'Next week' });
  await shot('23-negotiation-logcall');
  await saveCall();
  await shot('24-deal-negotiation');
});

await step('25-won', async () => {
  await logDeal({ type: 'Call', outcome: 'Spoke to them', text: 'PO received by email (PO 4471). Price and terms as agreed. Installation to start on the 12th; Suresh will arrange a shutdown window for the pump house.', ticks: ['Price, payment', 'PO, LOI'], stage: 'Won', next: '', when: null });
  await shot('25-won-logcall');
  await saveCall();
  await shot('26-deal-won');
  await p.mouse.wheel(0, 900); await shot('26-deal-won-aftersale');
});

await step('27-lost', async () => {
  await go('/deals');
  const card = p.getByText('Coastal Seafoods: cold room energy audit').first();
  await card.click(); await wait(2000);
  await p.getByRole('button', { name: /Lost/ }).first().click(); await wait(1000);
  await shot('27-lost-dialog');
  await p.keyboard.press('Escape');
});

await step('28-account', async () => {
  await go('/accounts');
  await shot('28-accounts');
  await p.getByText('Flowline Pumps Pvt Ltd').first().click(); await wait(2500);
  await shot('29-account-detail');
  await p.mouse.wheel(0, 900); await shot('29-account-detail-2');
});

await step('30-contacts', async () => {
  await go('/contacts'); await shot('30-contacts');
  await p.getByText('Ravi Menon').first().click(); await wait(2500); await shot('31-contact-detail');
});

async function shotEl(name, loc, pad = 16) {
  await loc.scrollIntoViewIfNeeded(); await wait(600);
  await loc.evaluate((el) => el.scrollIntoView({ block: 'start' })); await p.mouse.wheel(0, -110); await wait(700);
  const bb = await loc.boundingBox();
  const clip = { x: Math.max(0, bb.x - pad), y: Math.max(0, bb.y - pad), width: Math.min(1440 - Math.max(0, bb.x - pad), bb.width + 2 * pad), height: Math.min(900 - Math.max(0, bb.y - pad), bb.height + 2 * pad) };
  await shot(name, { clip });
}
const section = (title) => p.getByText(title, { exact: true }).first().locator('xpath=ancestor::*[contains(@class,"card") or contains(@class,"rounded")][1]');

await step('32-quote', async () => {
  await go(dealPath());
  await shotEl('18-quote-final', section('Quote: products & services'));
  await shotEl('33-stage-checklist', section('Stage checklist')).catch(() => {});
});

await step('34-whatsapp', async () => {
  await go(dealPath());
  await p.getByText('Email / WhatsApp').first().click(); await wait(1000);
  await p.getByRole('button', { name: /WhatsApp/ }).filter({ hasNotText: 'Email' }).last().click().catch(() => {});
  await p.locator('textarea').first().fill('Hi Ravi, the installation team will reach Flowline at 9 am on the 12th. Please keep the pump-house shutdown window ready. Vivek, Harmonica');
  await shot('34-whatsapp-compose');
});

await step('35-myday', async () => {
  await go('/activities');
  for (const t of ['Overdue', 'Today', 'Upcoming', 'Done']) { await p.getByText(t, { exact: true }).first().click(); await shot('35-myday-' + t.toLowerCase(), { wait: 1200 }); }
  await p.getByText('Needs attention').first().click(); await wait(1500); await shot('35-myday-attention');
  await p.mouse.wheel(0, 800); await shot('35-myday-attention-2');
});

await step('36-products', async () => {
  await go('/products'); await shot('36-products');
  await p.getByRole('button', { name: /New product|New/ }).first().click(); await wait(1200);
  await shot('37-product-form');
  await p.keyboard.press('Escape');
});

await step('38-campaigns', async () => {
  await go('/campaigns'); await shot('38-campaigns'); await p.mouse.wheel(0, 700); await shot('38-campaigns-2');
  await go('/campaigns');
  await p.getByRole('button', { name: /New campaign|New/ }).first().click(); await wait(1200);
  await shot('39-campaign-form');
  await p.keyboard.press('Escape');
});

await step('40-import', async () => {
  await go('/leads');
  await p.getByRole('button', { name: /Import/ }).first().click(); await wait(1200);
  await shot('40-import');
  await p.keyboard.press('Escape');
});

await step('41-subs', async () => { await go('/subscriptions'); await shot('41-subscriptions'); });
await step('42-install', async () => { await go('/install-schedule'); await shot('42-install-schedule'); });
await step('43-automations', async () => { await go('/automations'); await shot('43-automations'); });
await step('44-pipeline-after', async () => { await go('/deals'); await shot('44-pipeline'); });

await step('45-reopen', async () => {
  // A lost deal to show win-back: find one, else mark the Coastal deal lost with a reason first.
  const r = await api('GET', '/deals?stage=lost&limit=5');
  let lost = (r.data || [])[0];
  if (!lost) {
    const all = await api('GET', '/deals?limit=50');
    const d = (all.data || []).find((x) => /Coastal/.test(x.name));
    await go('/deals/' + d._id);
    await p.getByRole('button', { name: /Lost/ }).first().click(); await wait(800);
    const sel = p.locator('.modal select, [role=dialog] select').first();
    if (await sel.count()) { const o = await sel.locator('option').allTextContents(); await sel.selectOption({ label: o.find((x) => /timing|budget|price/i.test(x)) || o[1] }); }
    else { const t = p.locator('[role=dialog] textarea, [role=dialog] input').first(); await t.fill('Budget moved to next financial year. Call back in April.'); }
    await shot('46-lost-reason');
    await p.getByRole('button', { name: 'Mark lost' }).click(); await wait(2500);
    lost = d;
  }
  await go('/deals/' + lost._id); await shot('47-deal-lost');
});

await step('48-bdm', async () => {
  await login('bdm@harmonica.local');
  await go('/'); await shot('48-dashboard-bdm'); await p.mouse.wheel(0, 900); await shot('48-dashboard-bdm-2');
  await login('director@harmonica.local');
  await go('/'); await shot('49-dashboard-director');
});

await step('50-lost', async () => {
  await login('sales@harmonica.local');
  const all = await api('GET', '/deals?limit=50');
  const d = (all.data || []).find((x) => /Coastal/.test(x.name));
  await go('/deals/' + d._id);
  if (d.stage !== 'lost') {
    await p.getByRole('button', { name: /Lost/ }).first().click(); await wait(800);
    await p.getByPlaceholder(/Price, budget/).fill('Budget deferred to next financial year (April). Liked the audit idea; call back in March.');
    await shot('46-lost-reason');
    await p.getByRole('button', { name: 'Mark lost' }).click(); await wait(2500);
  }
  await go('/deals/' + d._id); await shot('47-deal-lost');
  S.lostUrl = '/deals/' + d._id; save();
});

await step('51-products-admin', async () => {
  await login('admin@harmonica.local');
  await go('/products');
  await p.getByRole('button', { name: /New/ }).last().click(); await wait(1200);
  await shot('37-product-form');
  await p.keyboard.press('Escape');
});

await step('52-campaigns-mkt', async () => {
  await login('marketing@harmonica.local');
  await go('/campaigns'); await shot('38-campaigns');
  await p.mouse.wheel(0, 700); await shot('38-campaigns-2');
  await go('/campaigns');
  await p.getByRole('button', { name: /New/ }).last().click(); await wait(1200);
  await shot('39-campaign-form');
  await p.keyboard.press('Escape');
  await go('/automations'); await shot('43-automations');
  await go('/'); await shot('53-dashboard-marketing');
});

await step('60-quote-plan', async () => {
  await login('sales@harmonica.local');
  await go(dealPath());
  const sel = p.locator('select').filter({ hasText: 'Add a product or plan' }).first();
  const opts = await sel.locator('option').allTextContents();
  const o = opts.find((x) => /Cloud: Standard/.test(x));
  await sel.selectOption({ label: o }); await wait(500);
  const rows = p.locator('table tbody tr');
  const last = rows.last();
  await last.locator('input[type=number]').first().fill('20');
  await p.getByRole('button', { name: /Save quote/ }).click(); await wait(2500);
  await shotEl('18-quote-final', section('Quote: products & services'));
});

await step('61-quote-el', async () => {
  await login('sales@harmonica.local');
  await go(dealPath());
  const rows = p.locator('table tbody tr');
  const n = await rows.count();
  for (let i = 0; i < n; i++) { const t = await rows.nth(i).textContent(); if (/Installation/.test(t)) await rows.nth(i).locator('input[type=number]').first().fill('20'); }
  await p.getByRole('button', { name: /Save quote/ }).click().catch(() => {}); await wait(2500);
  await section('Quote: products & services').screenshot({ path: `${OUT}/18-quote-final.png` });
  console.log('shot 18-quote-final');
});

await b.close();
