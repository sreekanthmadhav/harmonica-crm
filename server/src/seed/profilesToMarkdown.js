/**
 * Writes docs/business-profiles/*.md from seed/profiles.js and seed/companies.js,
 * so the documents and the CRM always say the same thing.
 *
 *   node server/src/seed/profilesToMarkdown.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROFILES, CARE_RULES, TIERS, DORMANT_RULE } from './profiles.js';
import { COMPANIES } from './companies.js';
import { SETUP, SOURCE_LABELS } from './setup.js';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/business-profiles');
fs.mkdirSync(outDir, { recursive: true });

const list = (items = []) => items.map((x) => `- ${x}`).join('\n');
const AUDIENCE = { buyer: 'buyer (pays us)', partner: 'partner (refers or resells)', user: 'user, not a buyer (keep out of the sales pipeline)' };
const rupees = (n) => (n ? `₹${n.toLocaleString('en-IN')}` : 'not set yet');

const files = [];
for (const c of COMPANIES) {
  const p = PROFILES[c.key];
  if (!p) continue;
  const st = SETUP[c.key] || {};
  const md = [
    `# ${c.name}: business and customer profile`,
    '',
    `Website: ${c.website} · Tagline: "${c.tagline}"`,
    '',
    '> Built from the CEO\'s brief (5 Dec 2026) and the company website. The marketing, sales and product lists are recommendations; "(assumption)" marks figures to confirm. Generated from `server/src/seed/profiles.js`; edit that file (and seed/setup.js, seed/profiles-group.js) and re-run `node server/src/seed/profilesToMarkdown.js`.',
    '',
    '## Summary',
    '',
    p.summary,
    '',
    `**How it makes money.** ${p.businessModel}`,
    '',
    `**How customers buy.** ${p.howTheyBuy}`,
    ...(p.twoSided ? ['', `**Two-sided business.** ${p.twoSided}`] : []),
    ...(p.openDecision ? ['', `**Decision needed.** ${p.openDecision}`] : []),
    ...(p.idealCustomer ? ['', `**Ideal customer.** ${p.idealCustomer}`] : []),
    ...(p.note ? ['', `> ${p.note}`] : []),
    '',
    '## Why customers buy',
    '',
    list(p.valueProps),
    '',
    '## How we sell',
    '',
    p.salesMotion || '',
    '',
    `**Sales cycle.** ${p.salesCycle || 'to be measured'}`,
    '',
    '## Qualification questions (first call)',
    '',
    ...(p.qualification || []).map((q, i) => `${i + 1}. ${q}`),
    '',
    '## Products and services in the CRM',
    '',
    '| Code | Name | Type | Price |',
    '|---|---|---|---|',
    ...c.products.map((x) => `| ${x.sku} | ${x.name} | ${x.type} | ${rupees(x.price)}${x.billingCycle && x.billingCycle !== 'one_time' ? ` / ${x.billingCycle}` : ''} |`),
    '',
    ...(p.referenceCustomers?.length ? ['## Reference customers', '', list(p.referenceCustomers), ''] : []),
    '## How it is set up in the CRM',
    '',
    `What things are called: a lead is a **${st.terms?.lead || 'Lead'}**, a deal is a **${st.terms?.deal || 'Deal'}**, an account is a **${st.terms?.account || 'Account'}**.`,
    '',
    `**Sales pipeline:** ${(st.pipeline || c.pipeline).map((s) => `${s.label} (${s.probability}%)`).join(' → ')} → Won / Lost`,
    '',
    `**After the sale (tracked on each won ${(st.terms?.deal || 'deal').toLowerCase()}):** ${(st.delivery || []).map((d) => d.label).join(' → ')}`,
    '',
    `**Lead sources:** ${(st.leadSources || []).map((k) => SOURCE_LABELS[k] || k).join(', ')}`,
    '',
    `**Industries / domains:** ${(st.industries || []).join(', ')}`,
    '',
    `**Interested in:** ${(st.useCases || c.useCases || []).join(', ')}`,
    '',
    '**Questions on every lead** (stored in `details`):',
    '',
    ...(st.fields?.lead || []).map((f) => `- ${f.label}${f.options ? `: ${f.options.join(' / ')}` : ''}`),
    '',
    `**Fields on every ${(st.terms?.deal || 'deal').toLowerCase()}:**`,
    '',
    ...(st.fields?.deal || []).map((f) => `- ${f.label}${f.options ? `: ${f.options.join(' / ')}` : ''}`),
    '',
    '## Customer segments',
    '',
    ...p.segments.map((s) => `- **${s.name}.** ${s.description}`),
    '',
    '## Customer personas',
    '',
    'The key in brackets is what the CRM stores on leads and deals (`persona`).',
    '',
    ...p.personas.flatMap((x) => [
      `### ${x.name} (\`${x.key}\`)`,
      '',
      `Segment: ${x.segment}. Role: ${x.role}. Audience: ${AUDIENCE[x.audience] || x.audience}.`,
      '',
      `- **Goals:** ${x.goals.join('; ')}`,
      `- **Pains:** ${x.pains.join('; ')}`,
      `- **Buying triggers:** ${x.triggers.join('; ')}`,
      `- **Where to reach them:** ${x.channels.join('; ')}`,
      ...(x.objections?.length ? [`- **Objections:** ${x.objections.join('; ')}`] : []),
      `- **Offer:** ${x.offer}`,
      `- **First step:** ${x.firstStep}`,
      '',
    ]),
    '## Customer journey',
    '',
    p.journey.join(' → '),
    '',
    '## Returning customers',
    '',
    p.returningCustomers.definition,
    '',
    list(p.returningCustomers.treatment),
    '',
    '## Cross-sell inside the group',
    '',
    list(p.crossSell),
    '',
    '## Marketing: to do',
    '',
    list(p.marketing),
    '',
    '## Sales: to do',
    '',
    list(p.sales),
    '',
    '## Product: to do',
    '',
    list(p.product),
    '',
    '## Numbers to track',
    '',
    list(p.kpis),
    '',
    '## Website fixes noticed',
    '',
    list(p.websiteFixes),
    '',
  ].join('\n');
  const file = `${c.key}.md`;
  fs.writeFileSync(path.join(outDir, file), md);
  files.push([c, file]);
}

const index = [
  '# Group business profiles',
  '',
  'One CRM for the companies of Kabani Tech Pvt Ltd. Each profile covers the customers, personas, journey, and the to-do list for marketing, sales and product. The same content is shown in the CRM under **Customer profiles**, and the persona playbook appears on every lead and deal that has a persona. Generated from `server/src/seed/profiles.js` by `node server/src/seed/profilesToMarkdown.js`.',
  '',
  '| Company | What it sells | Profile |',
  '|---|---|---|',
  ...files.map(([c, f]) => `| ${c.name} | ${c.description} | [${f}](${f}) |`),
  '',
  '## Customer care rules (all companies)',
  '',
  ...CARE_RULES.map((r, i) => `${i + 1}. ${r.rule}`),
  '',
  'The **Follow-up radar** page in the CRM lists every record that breaks one of these rules, for the selected company or the whole group.',
  '',
  '## Customer tiers',
  '',
  'Worked out automatically from won deals across every company (`server/src/services/customers.js`).',
  '',
  ...TIERS.map((t) => `- **${t.label}:** ${t.rule}`),
  `- ${DORMANT_RULE}`,
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'README.md'), index);
console.log(`Wrote ${files.length + 1} files to ${outDir}`);
