# Kabani Tech: business and customer profile

Website: https://www.kabanitech.com · Tagline: "Build, Scale, and Ship Technology Faster"

> Built from the CEO's brief (5 Dec 2026) and the company website. The marketing, sales and product lists are recommendations; "(assumption)" marks figures to confirm. Generated from `server/src/seed/profiles.js`; edit that file (and seed/setup.js, seed/profiles-group.js) and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

Kabani Tech is a product design and development firm, working like a hardware accelerator: people who have an idea in IoT, robotics, MedTech or software (startups, individual innovators, companies, institutions) come to us, and we design and develop the product for them, from idea to prototype, pilot batch and production-ready design. It is also the parent of Harmonica, OneIQ, Nokoo and Eventribe.

**How it makes money.** Design and development fees per project, sold in phases (feasibility, prototype, pilot batch, production design) and paid by milestones, usually with an advance. Each finished phase is the natural sale of the next one; sustaining engineering can become a retainer.

**How customers buy.** An idea owner contacts us (website "Start a project", referral, incubator, LinkedIn, events). We hold a discovery call, sign an NDA if they want one, scope feasibility, then send a phase-wise proposal.

**Ideal customer.** An idea owner with a clear problem, a budget or funding path and a date that matters (investor demo, pilot customer, launch), but no complete in-house team for electronics, firmware, mechanical and software.

## Why customers buy

- Idea to product under one roof: electronics, PCB, firmware, mechanical, app and cloud
- IoT, robotics, MedTech and software experience, proven by our own products (Harmonica, OneIQ, Nokoo, Eventribe)
- Phase-wise commitment: pay for feasibility or a prototype first, then decide
- Design for manufacturing from day one, so the prototype can become a product
- NDA and clear IP terms before details are shared

## How we sell

Consultative and founder-led. The first sale is a feasibility study or a prototype phase; every phase is its own project in the CRM, so the next phase is a planned repeat sale. The account owner stays with the client through delivery.

**Sales cycle.** 2 to 8 weeks for a feasibility or prototype phase; 2 to 6 months for corporate and MedTech projects (assumption).

## Qualification questions (first call)

1. What problem does the product solve, and who will pay for it?
2. Where is the idea today: idea, sketches, proof of concept, prototype?
3. Which domain: IoT, robotics, MedTech, software, or a mix?
4. Budget range for this phase, and is it funded (self, grant, investor, company budget)?
5. Which date matters: investor demo, pilot customer, trade show, certification?
6. Who decides and signs: founder, board, purchase team?
7. Production volume they expect, and target unit cost
8. IP expectation and any certification path (medical, wireless, automotive)

## Products and services in the CRM

| Code | Name | Type | Price |
|---|---|---|---|
| KT-SVC-DESIGN | Product design & engineering | service | not set yet |
| KT-SVC-EMBED | Embedded systems & firmware | service | not set yet |
| KT-SVC-PCB | PCB design & layout | service | not set yet |
| KT-SVC-PROTO | Prototype build | service | not set yet |
| KT-SVC-PILOT | Pilot build batch | service | not set yet |
| KT-SVC-DFM | Production-ready design (DFM) | service | not set yet |
| KT-SVC-SW | Custom software development | service | not set yet |
| KT-SVC-MEDTECH | MedTech product development | service | not set yet |
| KT-SVC-IDEA | Idea review & feasibility study | service | not set yet |
| KT-SVC-ROBOTICS | Robotics & automation development | service | not set yet |
| KT-NOKOO | Nokoo (AI agent operations) | software | not set yet / yearly |

## How it is set up in the CRM

What things are called: a lead is a **Enquiry**, a deal is a **Project**, an account is a **Client**.

**Sales pipeline:** Idea received (10%) → Discovery call (20%) → NDA signed (30%) → Feasibility & scoping (45%) → Proposal sent (60%) → Negotiation (80%) → Won / Lost

**After the sale (tracked on each won project):** Kick-off & requirement freeze → Design: electronics, mechanical, firmware, software → Prototype build → Testing & validation → Pilot batch → Production handover → Support & next version

**Lead sources:** Website, Referral, LinkedIn, Incubator / accelerator, Startup event / hackathon, College / research lab, Expo / trade show, WhatsApp, Partner, Existing group customer, Other

**Industries / domains:** IoT & connected devices, Robotics & automation, MedTech & healthcare devices, Software & apps, Consumer electronics, Industrial equipment, Agritech, EV & energy, Other

**Interested in:** Product design, Electronics & PCB design, Embedded firmware, Mechanical & enclosure design, App & cloud software, Prototyping, Pilot batch, Production-ready design (DFM), Certification support

**Questions on every lead** (stored in `details`):

- Who is asking: Startup / Individual innovator / MSME / Large company / corporate R&D / Academic / research institution / Incubator programme
- Where the idea is today: Just an idea / Sketches / concept / Proof of concept / Working prototype / Ready for production
- Budget range: Under ₹2 lakh / ₹2–10 lakh / ₹10–25 lakh / ₹25 lakh – 1 crore / Above ₹1 crore / Not sure yet
- Funding: Self-funded / Grant / incubator funding / Angel / VC funded / Company budget approved / Looking for funding
- Date that matters (demo, launch, investor)
- Expected volume (units a year)
- IP expectation: Client owns all IP / Shared IP / Licence model / To discuss
- Certification path: None / Medical device / Wireless / EMC / Automotive / Other
- NDA

**Fields on every project:**

- Phase being sold: Feasibility study / Prototype / Pilot batch / Production design / Sustaining engineering
- Commercial model: Fixed-price phase / Milestone-based / Time & material / Retainer
- Milestones
- Advance (%)
- IP agreed: Client owns all IP / Shared IP / Licence model / To discuss
- Likely next-phase value (₹)

## Customer segments

- **Startups.** Founders turning an idea into a product, often funded by grants, incubators or angels.
- **Individual innovators.** Engineers, doctors, makers and inventors with an idea and limited budget.
- **Companies (MSME and corporate).** Businesses that want a new or smarter product, or extra engineering capacity.
- **MedTech innovators.** Clinicians, biomedical startups and hospital innovation cells building devices.
- **Institutions and incubators.** Colleges, research labs and incubator programmes whose teams need build partners.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### Startup founder with a product idea (`startup_founder`)

Segment: Startups. Role: Founder / CTO (decides and pays). Audience: buyer (pays us).

- **Goals:** A working prototype for investors or a first customer; A clear path and cost to production
- **Pains:** No in-house hardware team; Vendors who stop after the prototype; Runway pressure
- **Buying triggers:** Grant or funding round received; Pilot order from a customer; Demo day or expo date
- **Where to reach them:** Incubators and startup programmes; LinkedIn; Founder referrals; Startup events and hackathons
- **Objections:** Cost and payment terms; Who owns the IP; Timeline certainty
- **Offer:** Feasibility study, then a fixed-scope prototype paid by milestones, with an NDA up front.
- **First step:** Discovery call within 2 working days; NDA the same week.

### Individual innovator (`individual_innovator`)

Segment: Individual innovators. Role: Inventor, engineer or doctor (pays personally or through a grant). Audience: buyer (pays us).

- **Goals:** See the idea working; Something to show investors or a grant committee
- **Pains:** Limited budget; Does not know what it will cost or how long it takes
- **Buying triggers:** Grant call or competition; Patent filed
- **Where to reach them:** Referrals; Colleges and maker communities; Instagram and YouTube build videos; WhatsApp
- **Objections:** Price; Fear of the idea being copied
- **Offer:** A small paid feasibility study with a costed roadmap; prototype only when funded.
- **First step:** Free 30-minute idea review, then a feasibility quote.

### Company adding a new product (`msme_owner`)

Segment: Companies (MSME and corporate). Role: Owner / MD of an MSME. Audience: buyer (pays us).

- **Goals:** A smarter or connected version of what they make; Fewer imported parts
- **Pains:** No engineers for electronics; Unsure what is possible or what it costs
- **Buying triggers:** A customer asks for IoT features; Competitor launches a smart product; Government scheme or subsidy
- **Where to reach them:** Industry associations and industrial parks; Trade expos; Referrals from clients; Harmonica and OneIQ customers
- **Objections:** Upfront engineering cost; Risk of a project that never finishes
- **Offer:** Paid scoping study with a costed roadmap, then design and a pilot batch.
- **First step:** Factory or office visit to see the product.

### Corporate R&D or innovation lead (`corporate_rnd`)

Segment: Companies (MSME and corporate). Role: R&D manager (user); purchase team (buyer). Audience: buyer (pays us).

- **Goals:** Extra engineering capacity for a defined package; Good documentation for handover
- **Pains:** Internal backlog; Vendor registration takes long
- **Buying triggers:** New product programme; Budget release at the start of a quarter or year
- **Where to reach them:** LinkedIn; Engineering events; Direct outreach to R&D heads
- **Objections:** Vendor registration and compliance; Confidentiality; Documentation quality
- **Offer:** Defined work package with a fixed price, documentation standard and NDA.
- **First step:** Capability presentation and vendor registration documents.

### MedTech innovator (`medtech_innovator`)

Segment: MedTech innovators. Role: Clinician-founder or biomedical startup founder. Audience: buyer (pays us).

- **Goals:** A device ready for clinical evaluation; Design records for the regulatory path
- **Pains:** Regulatory requirements are unclear; Few teams understand medical use
- **Buying triggers:** Grant or innovation award; Hospital pilot opportunity
- **Where to reach them:** Medical colleges and hospital innovation cells; MedTech incubators; Referrals
- **Objections:** Regulatory experience; Long timelines
- **Offer:** Prototype with design documentation; regulatory partners brought in where needed (confirm scope before promising).
- **First step:** Call with the clinician and the engineer together.

### Institution or incubator lead (`institution_lead`)

Segment: Institutions and incubators. Role: Incubator manager, professor or lab head (partner and buyer). Audience: partner (refers or resells).

- **Goals:** Build partners for their startups and student teams; Projects that finish
- **Pains:** Teams stuck between idea and prototype; No fabrication and design support
- **Buying triggers:** New incubation cohort; Funded research project
- **Where to reach them:** Incubator networks; College events; Direct visits
- **Objections:** Budget per team is small
- **Offer:** A "prototype sprint" package for their teams, with a referral arrangement.
- **First step:** Meeting with the incubator manager.

## Customer journey

Idea received → Discovery call → NDA signed → Feasibility & scoping → Proposal sent → Negotiation → Won → Kick-off → Design → Prototype → Testing & validation → Pilot batch → Production handover → Support & next version

## Returning customers

A client who comes back for the next phase (pilot, production, next version) or with a new idea.

- Same project lead as last time, who knows the design history
- Proposal within 3 working days using the earlier project records
- Priority slot in the build schedule
- Next phase offered before the current one closes, so there is no gap

## Cross-sell inside the group

- Growing startup clients: OneIQ (HR + projects with automated stand-ups)
- Industrial clients: Harmonica for energy and machine monitoring
- Product launches, demo days and workshops: Eventribe

## Marketing: to do

- Position Kabani as the "idea to product" partner: a simple 4-step story (idea, prototype, pilot, production) on the website and brochure
- Publish 3 to 5 build stories (with permission): the idea, what we built, where it is now; one per domain (IoT, robotics, MedTech, software)
- Partner with incubators and colleges: a fixed-price prototype sprint for their teams
- Founder-led LinkedIn and short build videos on YouTube and Instagram, weekly
- Show up at startup events and hackathons with a "bring your idea" desk

## Sales: to do

- Every enquiry: discovery call within 2 working days and qualify on stage, domain, budget, funding, date and decision maker
- Standard NDA and a one-page scoping template ready
- Proposal within 5 working days of scoping, priced per phase with milestones
- Log each phase as its own project; at every handover open the next-phase project with a date

## Product: to do

- Package services as fixed-scope offers: idea review, feasibility study, prototype sprint, pilot batch
- Keep reusable reference designs (IoT gateway, sensor node, motor controller, app and cloud) to cut time to prototype
- Project tracker shared with the client (milestones and payments) from the CRM after-sale track

## Numbers to track

- Enquiries a month, by domain
- Days from enquiry to proposal
- Proposal win rate
- Average project value
- Share of clients who buy a second phase
- Revenue from returning clients

## Website fixes noticed

- "Products" in the header menu is plain text, not a link.
- The footer phone link dials a different number from the one shown.
- Two different LinkedIn page addresses are used.
- Footer says "Kabani Tech makerspace" while other sites say "Kabani Tech Pvt Ltd".
- No client logos or case studies on the pages read.
- Robotics is not mentioned on the site, though it is one of the domains.
