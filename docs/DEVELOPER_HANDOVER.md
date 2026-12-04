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
| Business profiles | `server/src/seed/profiles.js` → `Company.profile`; UI: Companies → Business profile | Segments, personas, journey, returning-customer treatment, cross-sell, marketing/sales/product to-dos, KPIs. |
| Personas on records | `Lead.persona`, `Deal.persona` (persona `key`) | Options come from the selected company's profile. Copied from lead to deal on conversion. |
| Customer tiers | `services/care.js` → `Account.relationship` | Prospect, New customer, Repeat, Group customer, Key account, plus a Dormant flag. Recomputed on deal won/lost and every 6 hours. |
| Returning customers | `services/care.js` `recognizeReturning` (on `lead.created`) | Matches email, phone, earlier converted lead, or exact company name. Flags the lead, score ≥ 75, high-priority call due in 2 hours, FYI task to the account owner. |
| Customer care queues | `routes/care.js`, page `/care` | Returning customers waiting, no owner, not contacted in 24 h, overdue follow-ups, no next step, untouched 14 days, deals past close date, customers quiet 60 days, renewals in 60 days, cross-sell (group view). |
| Company sync | `seed/companies.js` `syncCompanies` (runs at start-up) | Adds missing group companies with their catalogue and profile. Never deletes. |
| Leads → accounts → deals → subscriptions, campaigns, automations, integrations, dashboard | see README | Unchanged from the first version. |

Tests: `npm test` (needs MongoDB; see README). 16 API tests, including company separation, returning-customer
recognition, tiers and the company sync.

## 3. Rules the code must keep

1. **Company separation.** Every query on a company-owned model merges `req.companyFilter`. A user only reaches
   companies in `req.companyIds`. New company-owned models need a `firm` field and the same filter.
2. **Shared customer master.** Accounts and contacts have no `firm`. A customer's history across companies is what
   makes "returning" and "group customer" work. Do not split accounts per company.
3. **Computed fields are not editable.** `relationship`, `returningCustomer` and `matchedAccount` are stripped from
   request bodies (`routes/crud.js` `PROTECTED`).
4. **Persona keys are stable.** Rename a persona's `name` freely; changing a `key` orphans the leads that use it.
5. **Thresholds live in one place.** `CARE` in `services/care.js` (key-account value, dormant days, call-back hours).

## 4. Roadmap for the scaled-up version

Ordered by value to the business. Each item names what done looks like.

### Phase 1: capture every customer (no one missed)
- **Website and app lead capture.** API key per company; `POST /api/public/leads` used by kabanitech.com,
  harmonicaenergy.com, oneiq.xyz (demo form) and eventribe.in (host sign-up). Done when every form submission and
  every new Eventribe host appears as a lead in the right company within a minute.
- **WhatsApp inbox.** Inbound WhatsApp Business messages create or update leads and show on the timeline.
- **Duplicate detection on create.** Warn in the form when email/phone/company already exists (the server match in
  `findExistingAccount` is the starting point).
- **Assignment rules.** Round-robin or territory-based owner assignment per company, so the "no owner" queue stays
  empty.
- **Notifications.** Daily email/WhatsApp digest per user of their care queues; instant alert for returning customers.

### Phase 2: treat returning customers better
- **Account 360 page.** Everything the group has done with a customer across companies: deals, subscriptions,
  tickets, events, payments, on one page with the tier on top.
- **Customer success playbooks.** Onboarding checklists per company (Kabani project milestones, Harmonica
  installation, OneIQ first payroll, Eventribe first event) as task templates created when a deal is won.
- **Quarterly business reviews for key accounts** as recurring tasks, with a one-page summary generated from the data.
- **Renewal workflow.** 60/30/7-day steps, renewal quotes from the subscription, churn reason when lost.
- **Health score** from usage (Harmonica telemetry, OneIQ active employees, Eventribe events per month) plus
  support issues and payment status.

### Phase 3: grow (path to new customers)
- **Persona-based campaigns.** Audience by company + persona + tier; templates per persona from the profiles.
- **Cross-sell engine.** The `cross_sell` queue becomes suggestions with reasons (e.g. "OneIQ customer with a factory →
  Harmonica").
- **Partner channel.** Energy auditors/ESCOs (Harmonica), incubators (Kabani), accountants (OneIQ), venues (Eventribe)
  as partner accounts with referral tracking and commission.
- **Reports per company.** Funnel by persona, conversion by source, time to first response, repeat revenue share,
  the KPIs listed in each business profile.

### Phase 4: platform
- Profile editor in the UI (today profiles are edited in `seed/profiles.js` or through `PATCH /api/companies/:id`).
- Per-company custom fields (Harmonica site data, Kabani project specs, OneIQ headcount, Eventribe event stats)
  instead of the Harmonica-specific fields on leads and accounts.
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
