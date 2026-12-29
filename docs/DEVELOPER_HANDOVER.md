# Developer handover: Kabani Tech group CRM

For the full-stack developer taking this CRM from a working first version to a scaled-up product.
Read this first, then [ARCHITECTURE.md](ARCHITECTURE.md) and [business-profiles/](business-profiles/README.md).

## 1. What the business needs

Kabani Tech Pvt Ltd runs four businesses from one CRM:

| Company | What it sells | Who buys | How they buy |
|---|---|---|---|
| **Kabani Tech** (kabanitech.com) | Product design and engineering: IoT, embedded, PCB, robotics, MedTech, prototypes, pilot builds | Hardware startups, MSMEs, corporate R&D, MedTech innovators, robotics teams | Enquiry → requirement call → NDA & scoping → proposal (project, milestone payments) |
| **Harmonica Energy** (harmonicaenergy.com) | IoT energy and asset monitoring: panel kit, sensors, platform subscription, HAI assistant | Plants, cold storage, campuses/hospitals, utilities, energy auditors (partners) | Site survey → pilot → proposal (hardware + yearly subscription) |
| **OneIQ** (oneiq.xyz) | HR and work management: attendance, payroll, leave, projects, AT100 terminal | MSME owners, HR/admin staff, startup founders | Demo → trial → quote (yearly plan, renewal from year 2) |
| **Eventribe** (eventribe.in) | Event pages, QR tickets, guest lists and check-in for hosts | Workshop hosts, studios, communities, trainers, retreat organisers | Self-service sign-up; commission per paid ticket or paid plan |

The CEO's two goals for the CRM, in their words: **no customer is missed**, and **returning customers get better
treatment**. The CRM must be a path to find new customers and keep existing ones.

## 2. What is built (December 2026)

Stack: React 18 + Vite + Tailwind (client), Express + Mongoose (server), MongoDB, Docker Compose. One container
serves the API and the built client on port 5000.

| Area | Where | Notes |
|---|---|---|
| Companies and switcher | `models/Company.js`, `middleware/company.js`, `client/src/context/CompanyContext.jsx` | `X-Company` header; records carry `firm`. Accounts and contacts are shared across the group. |
| Per-company sales set-up | `server/src/seed/setup.js` → `Company.terms`, `pipeline`, `delivery`, `leadSources`, `industries`, `useCases`, `fields` | Each business works differently: Kabani sells **projects** (idea → NDA → feasibility → proposal; after the sale: design → prototype → pilot → production), OneIQ sells **subscriptions** in two products (HR & payroll with fingerprint/RFID devices for MSMEs; HR + projects with automated stand-ups), Eventribe tracks **events** per organiser (drafted → published → registrations → event day; after: payout → report → next event). Company-specific questions are stored in `Lead.details` / `Deal.details` and carried from lead to deal on conversion. Won deals get an **after-sale track** (`Deal.delivery`, `PATCH /api/deals/:id/delivery`). |
| Business profiles | `server/src/seed/profiles.js` → `Company.profile`; UI: **Customer profiles** page (view and edit) | Segments, personas (buyer / partner / user), qualification questions, journey, returning-customer treatment, cross-sell, marketing/sales/product to-dos, KPIs, website fixes. The same file generates `docs/business-profiles/*.md`. |
| Personas on records | `Lead.persona`, `Deal.persona`, `Contact.persona` (persona `key`) | Options come from the record's company profile. Copied from lead to deal on conversion. A **persona playbook** (offer, first step, pains, objections, qualification questions) shows beside each lead and deal. |
| Customer tiers | `services/customers.js` `refreshAccountStats` → `Account.tier`, `lifetimeValue`, `wonDeals`, `firmsBought`, `dormant` | Prospect, New customer, Repeat, Group customer, Key account, plus a Dormant flag (no contact for 90 days). Recomputed on deal won/lost and every 6 hours. |
| Returning customers | `services/customers.js` `matchExistingCustomer`, used by `routes/leads.js` before a lead is saved | Matches email, phone, or exact company name across the group, counting only accounts that have bought (won deals, or type customer, partner, channel, churned), because every lead now creates a prospect account. Flags the lead (`returning`, `existingAccount`, `matchReason`), score ≥ 60, owner = the account's owner, high-priority call due in 2 hours. Also flags repeat enquiries from the same person (`duplicateOf`). `POST /api/leads/check` runs the same match without saving. |
| Relationship with the group | `GET /api/accounts/:id/relationship`; panel on each account page | Per company: status, won value, open pipeline, MRR, next renewal; companies not yet sold to, with a one-click cross-sell deal. |
| Needs attention (was Follow-up radar) | `routes/attention.js` (`GET /api/attention`), the *Needs attention* tab of My day (and `/radar`), count on My day in the menu and a strip on the dashboard | Returning customers waiting, no owner, not contacted in 24 h, no contact for 14 days, no or overdue next step, deals past close date, deals stuck 21 days, renewals within 60 days, customers quiet 60 days (dormant marked), cross-sell chances (group view). Scoped to the user's own/team records. Shows the group's care rules. |
| Company sync | `seed/companies.js` `syncCompanies` (runs at start-up) | Adds missing group companies with their catalogue and profile; fills only missing profile sections; new personas arrive once per `PROFILE_VERSION`. Never deletes or overwrites edits. |
| Personas (add / edit) | **Customer profiles** page: *Add persona*, and edit / remove on each persona card; `PATCH /api/companies/:id` with `profile.personas` | Every company. A new persona gets a `key` from its name (`slugKey`) and can be picked on leads, deals, contacts and call scripts straight away. |
| Call scripts | `models/CallScript.js`, `routes/scripts.js` (`/api/scripts`), page `/scripts`, *Call script* button on lead and deal pages; starters in `seed/scripts.js` | A script belongs to a company and to product variants (`products`, empty = all) and personas (`personas`, empty = all), with a purpose (first call, follow-up, demo, closing, after the sale, renewal, win back). **Versions:** all versions of one script share `family`; numbers are `major.minor`. `POST /:id/versions {bump: 'minor'|'major'}` saves a new version (a draft unless `publish: true`); drafts are edited in place, live and retired versions never change. Only one version per family is live: `POST /:id/publish` retires the previous one. Permission `scripts`: sales and support can write drafts; directors, admins, BDMs and marketing can publish. `GET /api/scripts/suggest?lead=` or `?deal=` ranks live scripts by product match, persona match and the purpose that fits the stage. Starter scripts are added once per company at start-up (`addStarterScripts`, flag `Company.starterScriptsAt`). |
| Sample customers | `services/sampleData.js`, `GET/POST/DELETE /api/sample-data`, card on the **Companies** page | 10 made-up customers across the four companies at different steps (new lead, contacted, feasibility, pilot, selling, won with after-sale step). Every record is tagged `sample`; *Remove sample data* deletes them and their tasks. Loads only when none are loaded. |
| Import people | `routes/import.js` (`POST /api/import/contacts`, `POST /api/import/leads`), `client/src/components/ImportPeople.jsx` (*Import* on Contacts and Leads), template `client/public/templates/contacts-import-template.csv` | The browser reads the CSV (comma, semicolon or tab; Excel's UTF-8 BOM) and maps headings, including common other names (Mobile, Designation, Organisation). `dryRun: true` checks every row without saving. Contacts: matched by email, then phone; existing people are skipped or only their empty fields filled (`onExisting`), never changed outside the user's scope; accounts found by name or created (`createAccounts`). Leads: one company, same returning-customer and duplicate checks as a lead typed in; open duplicates are skipped. Everything imported is tagged `imported`. Sent in parts of 500 rows (`offset` keeps row numbers). Imports do not fire the "new lead" automations. |
| **Simplified sales flow** | `docs/SALES_FLOW.md`; `services/salesFlow.js`, `config/checklists.js`, `routes/calls.js`, `models/Attachment.js`; client `lib/dealHealth.js`, `components/LogCall.jsx`, `components/Conversation.jsx` | Four lead statuses (New, Contacted, Qualified, Not a fit). Saving a lead creates or links its account and contact. *Start deal* replaces Convert. Any stage move is allowed (skip, reopen). Each stage has a checklist; stages show green, amber, blue, red or grey. *Log call* records outcome, feedback, checklist, status or stage, and the dated next step in one save. Every open lead and deal keeps one open next-step task (`Activity.role = 'next_step'`). *My day* replaces Tasks & activities and the Follow-up radar (now its *Needs attention* tab). The *Email / WhatsApp* tab shows the whole conversation and sends email with attachments. Start-up runs `migrateSimplifiedFlow` (nurturing → contacted, checklists, links old leads, dates open deals' next steps from their open tasks). |
| Leads → accounts → deals → subscriptions, campaigns, automations, integrations, dashboard | see README | Unchanged from the first version. |

Tests: `npm test` (needs MongoDB; see README). 29 API tests, including the simplified flow (account and contact on save, Log call, one next-step task, checklists, attachments, conversation, webhook), call-script versions, sample data and imports, company separation, returning-customer
recognition, duplicate leads, tiers, the radar's scoping, the relationship panel and the company sync.

## 3. Rules the code must keep

1. **Company separation.** Every query on a company-owned model merges `req.companyFilter`. A user only reaches
   companies in `req.companyIds`. New company-owned models need a `firm` field and the same filter.
2. **Shared customer master.** Accounts and contacts have no `firm`. A customer's history across companies is what
   makes "returning" and "group customer" work. Do not split accounts per company.
3. **Computed fields are not editable.** Tier and lifetime-value fields on accounts and the returning-customer fields
   on leads are stripped from request bodies (`routes/crud.js` `PROTECTED`).
4. **Persona keys are stable.** Rename a persona's `name` freely; changing a `key` orphans the leads that use it.
5. **Thresholds live in two small places.** Radar thresholds in `RULES` (`routes/attention.js`), tier rules in
   `tierFor` and `DORMANT_DAYS` (`services/customers.js`). The wording shown to people is in `CARE_RULES` and `TIERS`
   (`seed/profiles.js`): change both together.
6. **Set-up changes go through `SETUP_VERSION`.** When you rename stage or persona keys in `seed/setup.js`, add them
   to `stageMap` / `PERSONA_MAP` and bump `SETUP_VERSION`; start-up moves existing deals and leads to the new keys once.
7. **The profile is a flexible document.** `Company.profile` is Mixed. Add sections freely; bump `PROFILE_VERSION` in
   `seed/profiles.js` when existing databases should receive new personas.

## 4. Roadmap for the scaled-up version

Ordered by value to the business. Each item names what done looks like.

### Phase 1: capture every customer (no one missed)
- **Website and app lead capture.** API key per company; `POST /api/public/leads` used by kabanitech.com,
  harmonicaenergy.com, oneiq.xyz (demo form) and eventribe.in (host sign-up). Done when every form submission and
  every new Eventribe host appears as a lead in the right company within a minute.
- **WhatsApp inbox.** Inbound WhatsApp Business messages create or update leads and show on the timeline.
- **Duplicate warning in the form.** The server already flags returning customers and repeat enquiries on save; call
  `POST /api/leads/check` while typing so the user sees it before saving.
- **Assignment rules.** Round-robin or territory-based owner assignment per company, so the "no owner" queue stays
  empty.
- **Notifications.** Daily email/WhatsApp digest per user of their radar; instant alert for returning customers.

### Phase 2: treat returning customers better
- **Account 360.** The relationship panel already shows deals, subscriptions and tier across companies; add support
  tickets, Eventribe events and payments.
- **Customer success playbooks.** Onboarding checklists per company (Kabani project milestones, Harmonica
  installation, OneIQ first payroll, Eventribe first event) as task templates created when a deal is won.
- **Quarterly business reviews for key accounts** as recurring tasks, with a one-page summary generated from the data.
- **Renewal workflow.** 60/30/7-day steps, renewal quotes from the subscription, churn reason when lost.
- **Health score** from usage (Harmonica telemetry, OneIQ active employees, Eventribe events per month) plus
  support issues and payment status.

### Phase 3: grow (path to new customers)
- **Persona-based campaigns.** Audience by company + persona + tier; templates per persona from the profiles.
- **Cross-sell engine.** The radar's `cross_sell` list becomes suggestions with reasons (e.g. "OneIQ customer with a factory →
  Harmonica").
- **Partner channel.** Energy auditors/ESCOs (Harmonica), incubators (Kabani), accountants (OneIQ), venues (Eventribe)
  as partner accounts with referral tracking and commission.
- **Reports per company.** Funnel by persona, conversion by source, time to first response, repeat revenue share,
  the KPIs listed in each business profile.

### Phase 4: platform
- Profile history: who changed a profile and when (the editor on the Customer profiles page saves in place today).
- An editor for the per-company set-up (fields, sources, after-sale steps) in the Companies page; today it is edited
  in `seed/setup.js`. Move Harmonica's built-in energy fields on leads and accounts into its `fields` too.
- Eventribe: create organiser leads automatically from sign-ups and sync each event's ticket numbers into its deal.
- Audit log, soft delete, data export, backups; SSO; mobile-friendly field app for site visits.
- Job queue (BullMQ or similar) instead of the in-process worker when running more than one API instance.

## 5. Open questions for the business

- **Eventribe discovery.** The website says "a tool for hosts, not a marketplace". If event discovery for attendees is
  planned, attendees become customers and need their own persona and data model. Decide before building.
- **Pricing gaps.** Harmonica and Kabani Tech prices, OneIQ Startups billing period and per-employee rate, Eventribe
  Pro/Business prices are not on the websites. Products with price 0 in the CRM need real prices.
- **Nokoo.** Listed as a Kabani Tech product in early access; tracked under Kabani Tech until it needs its own company.
- **Website fixes** listed at the end of each business profile.

## 6. Running it

See README: `docker compose up --build -d`, open http://localhost:5000. `npm run reset -w server -- --yes` clears all
data and creates one admin (asks for ADMIN_EMAIL / ADMIN_NAME). Regenerate the profile documents after editing
`seed/profiles.js` with `node server/src/seed/profilesToMarkdown.js`.
