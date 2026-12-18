# Channu Gam Samaj website · Documentation

User specification and full SDLC documents for the website of **શ્રી છન્નુ ગામ કડવા પાટીદાર કેળવણી સંસ્થા, ભરૂચ** (Channu Gam Samaj: originally 96 villages, 48 active today).

**Status:** draft v0.1 for review · 2026-12-18

## Start here

1. [00 · User specification](00-user-spec.md): what the site is for, who uses it, what each page does.
2. [13 · Open decisions](13-open-decisions.md): questions for the samaj, with recommended answers.

## All documents

| # | Document | What it covers |
| --- | --- | --- |
| 00 | [User specification](00-user-spec.md) | Purpose, personas, principles, every page in plain language, glossary, changes from the first draft |
| 01 | [Software requirements (SRS)](01-srs.md) | Numbered functional and non-functional requirements with priorities, traceability to the original request |
| 02 | [UX and information architecture](02-ux-and-information-architecture.md) | Design rules for low-tech users, sitemap, navigation, mobile-first wireframes, bilingual behaviour, accessibility |
| 03 | [Data model and schema](03-data-model.md) | Paper-form field mapping, ER diagram, tables, family ID, public views, SQL sketch |
| 04 | [Roles and permissions](04-roles-and-permissions.md) | Public, verified requester, executive, admin; permission matrix; how RLS enforces it |
| 05 | [Identity verification without login](05-identity-verification.md) | Options compared; recommended SMS code to the family's saved mobile, with representative call-back fallback |
| 06 | [Change requests and audit trail](06-change-request-workflow.md) | Request types, states, approval transaction, multiple admins, audit log |
| 07 | [Search design](07-search-design.md) | Directory (village → family → members), matrimony-style filters, blood group near my village, anti-scraping |
| 08 | [Privacy, consent and safety](08-privacy-and-consent.md) | Risks of a public directory, field visibility, opt-ins, contact policy, children, consent wording, DPDP Act notes |
| 09 | [Architecture and tech stack](09-architecture-and-tech-stack.md) | Static front end + Supabase + Edge Functions, API surface, performance budget, security, environments |
| 10 | [Test plan](10-test-plan.md) | Test levels, key test cases, security checklist, usability testing with villagers, acceptance |
| 11 | [Deployment and maintenance](11-deployment-and-maintenance.md) | Branches, setup, releases, data migration and launch, running the site, monitoring, cost |
| 12 | [Project plan](12-project-plan.md) | SDLC phases, sprints, reuse of the first draft, risks, definition of done |
| 13 | [Open decisions](13-open-decisions.md) | Decisions for Dev and the office bearers |
| 14 | [Security](14-security.md) | What is built, what to set up in Cloudflare, known gaps |

## Source of requirements

- Dev's requirements message of 2026-12-18 (landing page order, events, programs, village map (48 active villages) and representatives, member list, no-login add/edit/remove, admin approval, executive data entry, village/matrimony/blood search).
- The paper form **કૌટુંબિક માહિતી પત્રક** (family information form), mapped field by field in [03](03-data-model.md#1-the-paper-form).
- The first draft site built on 2026-12-14 (not yet in this repository), compared in [00 §6](00-user-spec.md#6-how-this-differs-from-the-first-draft-site).

Diagrams use Mermaid and render directly on GitHub.

## Presentation

[Channu-Gam-Samaj-Website-Spec.pptx](presentation/Channu-Gam-Samaj-Website-Spec.pptx): a 23-slide deck that explains each feature, shows the paper form used today, why the samaj needs it, how the data is stored and found, and the questions for the samaj leaders.
