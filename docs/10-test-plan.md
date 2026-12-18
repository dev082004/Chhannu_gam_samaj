# 10 · Test plan

## 1. Levels

| Level | Tool | What |
| --- | --- | --- |
| Database | pgTAP (Supabase CLI `supabase test db`) | RLS rules, public functions return only allowed columns, approval logic, audit log immutability, constraints |
| Edge Functions | Deno test | OTP rate limits, token signing/expiry, request validation |
| Front-end unit | Vitest | i18n fallback, age calculation, blood compatibility, education ordering, form validation |
| End-to-end | Playwright (Chromium mobile emulation + desktop) | Main user journeys in both languages |
| Accessibility | axe-core in Playwright, manual screen-reader pass (TalkBack) | WCAG 2.1 AA |
| Performance | Lighthouse CI on mobile profile | Budgets in [09](09-architecture-and-tech-stack.md#5-performance-budget) |
| Usability | Sessions with real users | See section 5 |
| Security | Manual checklist + RLS tests | See section 4 |

## 2. Key test cases

### Language
- TC-L1: First visit opens in Gujarati on every page.
- TC-L2: Switching to English on Members keeps the same village filter and results; reload stays English; `?lang=gu` link opens Gujarati.
- TC-L3: An event with no English text shows Gujarati in English mode, never a blank or a key name.
- TC-L4: Staff pages switch language too.

### Home
- TC-H1: Sections appear in the order of HOME-1.
- TC-H2: Carousel swipes, auto-advances, pauses on touch, stops with reduced motion.
- TC-H3: Shows max 3 upcoming and 3 past events; an event ending today is still upcoming until midnight IST.
- TC-H4: Program card expands and collapses; only one open at a time on phone.
- TC-H5: Selecting a village with zones asks for a zone; representative Call opens `tel:`, WhatsApp opens `wa.me` with the number.
- TC-H6: The village selector and map list exactly the 48 active villages; an inactive village is absent there but can still be chosen as vatan or mosal in the request form.

### Directory and search
- TC-S1: Village XYZ lists families with head first and members below; deceased members are absent.
- TC-S2: Name search "Ramesh" and "રમેશ" find the same person.
- TC-S3: Matrimony: female, ≥ graduate, village XYZ, age < 25 returns only opted-in, unmarried, adult members matching all filters (seed data has decoys for each condition).
- TC-S4: A 17-year-old opted-in member never appears in matrimony.
- TC-S5: Blood B+ in village X with compatible on: order is same village → neighbours → rest; groups B+, B−, O+, O− only; non-opted-in members absent.
- TC-S6: Public function responses contain no phone, email, address or birth date fields (schema assertion).
- TC-S7: 61st search in 10 minutes from one IP is refused with a friendly message.

### Requests and verification
- TC-R1: Add newborn: verify via OTP to the family's saved number, submit, get reference number; member not visible publicly until approved.
- TC-R2: Wrong code 5 times locks for 30 minutes.
- TC-R3: Token for family A cannot submit a request for family B.
- TC-R4: Expired token (31 min) is refused; user asked to verify again.
- TC-R5: New family request lands in "awaiting call"; cannot be approved until a representative confirms.
- TC-R6: Removal without reason is refused; approved removal of a deceased member sets status, keeps the row.
- TC-R7: 4th OTP request in an hour for the same family is refused.
- TC-R8: Status check by reference number shows pending/approved/rejected with reason.

### Executive and admin
- TC-E1: Executive enters a 9-member family in the paper-form grid, saves a draft, reloads, continues, submits.
- TC-E2: Duplicate warning when the same head name + village or mobile exists.
- TC-E3: Executive outside village scope cannot open that village's non-public data.
- TC-A1: Admin sees side-by-side diff; approving applies all items in one transaction; audit rows written with before/after and the admin's id.
- TC-A2: Two admins: when admin 1 has a request open, admin 2 sees "being reviewed by".
- TC-A3: Version conflict: family edited after the request was made → approval blocked until re-review.
- TC-A4: Admin cannot approve their own request when another admin exists.
- TC-A5: Nobody can update or delete `audit_log` rows (SQL as admin and service role through the API).
- TC-A6: Public sign-up for staff is impossible.

## 3. Test data

- Seed script with the real list of 96 villages (48 active) and talukas, fake families (≈ 500) and members covering every relation, education level, marital status, blood group, age edge (17/18/21/25/65/66), deceased and moved-out cases, and towns with zones.
- No real member data in test or preview environments.

## 4. Security checklist

- [ ] Anon key cannot `select` from `members`, `families`, `family_contacts`, `change_requests`, `audit_log`, `staff`.
- [ ] Public functions use explicit column lists and fixed `search_path`.
- [ ] Service key not present in built front-end files (CI grep).
- [ ] Edge Functions reject requests without Turnstile token where required.
- [ ] Rate limits verified for OTP, search and contact reveal.
- [ ] Admin accounts have second factor on.
- [ ] Private storage bucket for scans not readable anonymously.
- [ ] Content Security Policy and HTTPS-only headers present.

## 5. Usability testing with real users

Before launch, test with **at least 8 people**: 3 village elders, 2 homemakers, 2 young people, 1 representative, in their own homes or at a samaj event, on their own phones.

Tasks (in Gujarati, no help given):
1. Find who is the representative of your village.
2. Find the next samaj event and its place.
3. Read who can apply for the education support program.
4. Find a B+ donor near your village.
5. Find your own family in the list.
6. Add a (pretend) new member to your family.

Measure: success rate, time, where they hesitated, what words confused them. Target: 80% success on tasks 1–5 and 70% on task 6 without help; fix the top 5 issues before launch.

## 6. Acceptance

Version 1 is accepted when all **Must** requirements in [01](01-srs.md) pass their tests, the security checklist is complete, usability targets are met, and the samaj office bearers sign off the privacy decisions in [13](13-open-decisions.md).
