# Kabani Tech: business and customer profile

Website: https://www.kabanitech.com · Tagline: "Build, Scale, and Ship Technology Faster"

> Facts come from the company website (read 4 Dec 2026). The marketing, sales and product lists are recommendations. Generated from `server/src/seed/profiles.js`; edit that file and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

Kabani Tech Pvt Ltd is the parent company of the group. It is a product design and engineering team for IoT, embedded systems, robotics and MedTech, taking clients from concept to prototype, pilot builds and production-ready design under one roof. It also builds the group's own products: Harmonica, OneIQ and Nokoo.

**How it makes money.** Project-based engineering services, priced by quote and usually paid in milestones. Own products (Harmonica, OneIQ, Nokoo) are sold through their own companies.

**How customers buy.** Website "Start a Project" form, product "Book a demo" links, WhatsApp sales desk, brochure download.

**Ideal customer.** A hardware-led startup, MSME or R&D team with a funded product idea and no complete in-house electronics, firmware and software team.

## Why customers buy

- One team from concept to production-ready design, so nothing is lost between vendors
- Hardware, firmware, PCB, cloud and app skills in one place
- Proven by our own shipped products (Harmonica, OneIQ, Nokoo)
- Phase-wise engagement: pay for a prototype first, then decide on pilot and production

## How we sell

Consultative and founder-led. Each phase (prototype, pilot, production) is its own deal, so the next phase is a planned repeat sale.

**Sales cycle.** 3 to 8 weeks for a prototype phase; 2 to 6 months for enterprise and MedTech (assumption).

## Qualification questions (first call)

1. What is the product, who will buy it, and what does it replace?
2. What exists today: idea, drawings, a breadboard, an earlier prototype?
3. Is the budget funded (grant, round, internal), and how much is set aside for this phase?
4. What date matters (investor demo, pilot customer, trade show, certification)?
5. Who decides, and who signs the NDA and the purchase order?
6. Target volume and unit cost at production?
7. Any regulatory path (medical, automotive, wireless certification)?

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
| KT-NOKOO | Nokoo (AI agent operations) | software | not set yet / yearly |

## Sales pipeline stages

Enquiry (10%) → Requirement call (20%) → NDA & scoping (35%) → Proposal sent (55%) → Negotiation (75%) → Won / Lost

## Customer segments

- **Hardware and deep-tech startups.** Founders who need a working product without building an in-house electronics team.
- **MSMEs adding electronics to their products.** Manufacturers who want a smart or connected version of what they already make.
- **Corporate and institutional R&D.** R&D, innovation and engineering teams that outsource defined work packages.
- **MedTech innovators.** Biomedical startups, clinician-founders and hospital innovation cells.
- **Robotics and automation teams.** Robotics companies, automation integrators and university labs needing custom electronics and small batches.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### Hardware startup founder (`hardware_founder`)

Segment: Hardware and deep-tech startups. Role: Founder / CTO (decides and pays). Audience: buyer (pays us).

- **Goals:** A working prototype for investors or a first customer; A clear path and cost to production
- **Pains:** No in-house electronics or firmware team; Vendors who stop after the prototype; Bill of materials too expensive to scale
- **Buying triggers:** Funding round or grant received; Pilot order from a customer; Demo day or expo date
- **Where to reach them:** LinkedIn; Incubators and startup programmes; Founder referrals; WhatsApp
- **Objections:** Cost and payment terms; Who owns the IP; Timeline certainty
- **Offer:** Feasibility study, then a fixed-scope prototype with milestone payments and an NDA up front.
- **First step:** Requirement call within 2 working days, NDA the same week.

### MSME owner adding electronics (`msme_product_owner`)

Segment: MSMEs adding electronics to their products. Role: Owner / production head. Audience: buyer (pays us).

- **Goals:** A smart, connected version of an existing product; Fewer imported components
- **Pains:** Has no engineers for electronics; Unsure what is possible or what it costs
- **Buying triggers:** A customer asks for IoT features; Competition launches a smart product; Government scheme or subsidy
- **Where to reach them:** Industry associations and industrial parks; Trade expos; Referrals from existing clients
- **Objections:** Upfront engineering cost; Risk of a project that never finishes
- **Offer:** Short paid scoping study with a costed roadmap; then design and pilot batch.
- **First step:** Factory or office visit to see the product.

### Corporate R&D / innovation lead (`rnd_lead`)

Segment: Corporate and institutional R&D. Role: R&D manager (user); purchase team (buyer). Audience: buyer (pays us).

- **Goals:** Extra engineering capacity for a defined package (PCB, firmware, reverse engineering); Good documentation for handover
- **Pains:** Internal backlog; Vendor registration and procurement takes long
- **Buying triggers:** New product programme; Budget release at the start of a quarter or year
- **Where to reach them:** LinkedIn; Engineering events; Direct outreach to R&D heads
- **Objections:** Vendor registration and compliance; Quality of documentation; Confidentiality
- **Offer:** Defined work package with a fixed price, documentation standard and NDA.
- **First step:** Capability presentation and vendor registration documents.

### MedTech innovator (`medtech_innovator`)

Segment: MedTech innovators. Role: Clinician-founder / biomedical startup founder. Audience: buyer (pays us).

- **Goals:** A device prototype that can go into clinical evaluation; Design records ready for the regulatory path
- **Pains:** Regulatory requirements are unclear; Few engineering teams understand medical use
- **Buying triggers:** Grant or innovation award; Hospital pilot opportunity
- **Where to reach them:** Medical colleges and hospital innovation cells; Biotech and MedTech incubators; Referrals
- **Objections:** Regulatory experience; Long timelines and changing requirements
- **Offer:** Prototype with design documentation; regulatory partners brought in where needed (confirm scope before promising).
- **First step:** Requirement call with the clinician and the engineer together.

### Robotics / automation team (`robotics_team`)

Segment: Robotics and automation teams. Role: Engineering lead or lab head. Audience: buyer (pays us).

- **Goals:** Custom boards, motor control and sensors; Small batch manufacturing
- **Pains:** Off-the-shelf boards do not fit; Sourcing and assembly for small quantities
- **Buying triggers:** New robot or machine design; Competition or project deadline
- **Where to reach them:** Universities and labs; Automation integrators; LinkedIn
- **Objections:** Minimum order sizes; Lead times for components
- **Offer:** Custom electronics with component sourcing and a small-medium batch build.
- **First step:** Technical call with their engineer.

## Customer journey

Enquiry → Requirement call → NDA & scoping → Proposal → Negotiation → Won → Feasibility & architecture → Design (PCB, firmware, mechanical) → Prototype → Testing & validation → Pilot batch → Production-ready design & handover → Support and next revision

## Returning customers

A client who comes back for the next revision, a pilot or production batch, or a new product.

- Same project lead as last time
- Proposal within 3 working days using the earlier project records
- Priority slot in the build schedule
- Introduce Harmonica, OneIQ or Eventribe where they fit

## Cross-sell inside the group

- Hardware startups → OneIQ for their growing team
- Industrial clients → Harmonica for energy and machine monitoring
- Product launches → Eventribe for launch events and workshops

## Marketing: to do

- Publish 3–5 case studies (anonymised if needed, with client permission): problem, what was built, result.
- Make the industry pages (IoT & Industrial, MedTech, Robotics, Consumer & Enterprise) show real project examples.
- Founder-led LinkedIn posts about builds in progress, once a week.
- Partnerships with incubators and startup programmes: a fixed-price "prototype sprint" for their startups.
- Fix the website issues listed below.

## Sales: to do

- Qualify every enquiry on: stage (idea / prototype / production), budget range, deadline, IP expectations, decision maker.
- Send an NDA before the scoping call when the client asks; keep a standard template ready.
- Proposal within 5 working days of scoping, with milestones and payment per milestone.
- After delivery, book a follow-up for the next stage (pilot, production, next version) before closing the project.

## Product: to do

- Package the services into fixed-scope offers (feasibility study, prototype sprint, pilot batch) so buyers can say yes quickly.
- Keep a project template with milestones in the CRM so each project is tracked the same way.
- Nokoo: collect early-access sign-ups as leads under Kabani Tech until it gets its own company.

## Numbers to track

- Enquiries per month
- Enquiry to proposal time (days)
- Proposal win rate
- Average project value
- Share of revenue from repeat clients

## Website fixes noticed

- "Products" in the header menu is plain text, not a link.
- The footer phone link dials a different number from the one shown.
- Two different LinkedIn page addresses are used.
- Footer says "Kabani Tech makerspace" while other sites say "Kabani Tech Pvt Ltd".
- No client logos or case studies on the pages read.
