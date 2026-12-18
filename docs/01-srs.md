# 01 · Software requirements specification (SRS)

**Version:** 0.1 draft · 2026-12-18
**Source:** Dev's requirements of 2026-12-18 and the paper *કૌટુંબિક માહિતી પત્રક*. See [00 · User spec](00-user-spec.md) for context.

Priorities use MoSCoW: **M** must, **S** should, **C** could, **W** won't in version 1.

---

## 1. Scope

A public, bilingual (Gujarati default, English) website for the Channu Gam Samaj (originally 96 villages, 48 active today), with:

- information pages (home, events, programs, villages and representatives),
- a family-based member directory with search, matrimony-style search and blood-group search,
- a no-login request flow for families to add, edit or remove members,
- an executive login for bulk data entry in the paper-form layout,
- an admin login to approve every change and manage content.

## 2. Users and roles

| Role | Login | Summary |
| --- | --- | --- |
| Public visitor | No | Read everything public, use every search, send change requests after a phone check |
| Executive | Yes | Enter and edit families and members via the data-entry form; submissions go to approval |
| Admin | Yes | Approve or reject every change; manage content, villages, representatives, staff |

Details: [04 · Roles and permissions](04-roles-and-permissions.md).

---

## 3. Functional requirements

### 3.1 Language (LANG)

| ID | Requirement | Pri |
| --- | --- | --- |
| LANG-1 | Every page opens in Gujarati by default. | M |
| LANG-2 | A language button (ગુજરાતી / English) is visible in the header on every page, including admin and executive pages. | M |
| LANG-3 | Switching language changes all fixed labels, buttons, messages, dates and numbers without a page reload, and keeps the user on the same page and scroll position. | M |
| LANG-4 | The choice is remembered on the device (local storage) and in the URL (`?lang=en`) so shared links open in the sender's language. | M |
| LANG-5 | Content entered by admins (events, programs, representatives, villages) has Gujarati and English fields. If English is empty, Gujarati is shown. | M |
| LANG-6 | Member names are shown in Gujarati in Gujarati mode and in the English transliteration in English mode, falling back to Gujarati. | S |
| LANG-7 | Numbers can be shown in Gujarati digits (૧૨૩) in Gujarati mode; phone numbers always in Latin digits so they can be dialled and copied. | C |
| LANG-8 | Search accepts Gujarati or English input for names and village names (see [07](07-search-design.md)). | M |

### 3.2 Home page (HOME)

| ID | Requirement | Pri |
| --- | --- | --- |
| HOME-1 | Sections in this order: header, quick links, photo carousel, events, programs, villages map and representatives, member list preview, add/update family call-to-action, footer. | M |
| HOME-2 | Carousel: 3–6 admin-managed slides, swipe on touch, arrows on desktop, dots, auto-advance every 5 s, pauses on touch/hover, stops when reduced motion is set, captions in the current language. | M |
| HOME-3 | Events: 2–3 next upcoming events and 2–3 most recent past events/meetings, each with date, title and place, linking to its detail; a "See all events" button to the Events page. | M |
| HOME-4 | Programs: 1–2 programs marked "show on home" as cards; each card expands in place to show eligibility, benefits, how to apply, documents, deadline and contact; a "See all programs" button. | M |
| HOME-5 | Villages map image of the 48 active villages, zoomable by pinch on phones; a village selector under it; for villages with zones, a zone selector; then the representative(s) with Call and WhatsApp buttons. | M |
| HOME-6 | Member list preview: up to 10 families (head's name, village, number of members), a "See full list" button to the directory. | M |
| HOME-7 | An "Add or update your family" button under the preview starts the request flow. | M |
| HOME-8 | Quick-link buttons near the top: Find blood donor, Find a member, Representative, Events. | S |
| HOME-9 | Tapping a village marker on the map selects that village. | C |

### 3.3 Events (EVT)

| ID | Requirement | Pri |
| --- | --- | --- |
| EVT-1 | Events page lists Upcoming (soonest first) and Past (newest first). An event is upcoming until its end date has passed in India time. | M |
| EVT-2 | Filter by type and year. | S |
| EVT-3 | Event detail: title, date and time, place with map link, description, photos, optional meeting minutes. | M |
| EVT-4 | Share an event on WhatsApp with a link in the current language. | S |
| EVT-5 | Add to calendar (.ics download). | C |

### 3.4 Programs (PRG)

| ID | Requirement | Pri |
| --- | --- | --- |
| PRG-1 | Programs page lists all published programs as expandable cards with an Open / Closed / Always open badge. | M |
| PRG-2 | Each program shows summary, eligibility, benefits, how to apply, documents needed, deadline and contact people with Call/WhatsApp buttons. | M |
| PRG-3 | Filter by category (education, medical, financial aid, felicitation, other). | S |
| PRG-4 | Each program has its own shareable link that opens the card expanded. | S |
| PRG-5 | Online application forms. | W |

### 3.5 Villages and representatives (VIL)

| ID | Requirement | Pri |
| --- | --- | --- |
| VIL-1 | The 96 original villages are a fixed list maintained by admins, with Gujarati and English names, taluka, an optional map position and an **active** flag. 48 are active today. | M |
| VIL-1a | Only active villages appear in the home-page selector, the map, the Villages page, directory filters and executive data entry for new families. All 96 stay available as choices for native village (vatan) and maternal village (mosal). | M |
| VIL-1b | An admin can mark a village active or inactive; the count shown on the site ("48 ગામો") updates automatically. | S |
| VIL-2 | Big towns have zones; each zone has a description of the area it covers so users can find theirs. | M |
| VIL-3 | Each village or zone shows its representative(s): name, role, optional photo, Call and WhatsApp buttons. | M |
| VIL-4 | The village selector is searchable (type a few letters in Gujarati or English). | M |
| VIL-5 | A Villages page lists all villages grouped by taluka with their representatives. | S |
| VIL-6 | Representative data is static content edited only by admins. | M |

### 3.6 Member directory (DIR)

| ID | Requirement | Pri |
| --- | --- | --- |
| DIR-1 | Search members by village: the result is a list of families, each showing the head (વડા) first with that family's members listed below. | M |
| DIR-2 | Tapping a family opens its card with all active members and their public fields, in serial order. | M |
| DIR-3 | Search by name (Gujarati or English, partial), by family code, and by village/zone. | M |
| DIR-4 | Results are paged (25 families per page) with a "load more" button. | M |
| DIR-5 | The public sees only the fields allowed in [08 · Privacy](08-privacy-and-consent.md). | M |
| DIR-6 | Deceased and moved-out members are not shown in the public list. | M |
| DIR-7 | A printable family sheet in the paper-form layout, for admins and executives. | S |

### 3.7 Matrimony search (MAT)

| ID | Requirement | Pri |
| --- | --- | --- |
| MAT-1 | Filters: gender, age from–to, marital status (default: unmarried), education level (at least / exactly), village, vatan, mosal, occupation category, current city. | M |
| MAT-2 | Example that must work: female, graduate or above, village XYZ, age under 25. | M |
| MAT-3 | Only adult members whose family has opted them in (`show_in_matrimony`) appear. | M (safeguard, see [13](13-open-decisions.md)) |
| MAT-4 | Optional "exclude same vatan / same mosal" filter, for families who prefer not to match within the same native or maternal village (to be confirmed with the samaj). | C |
| MAT-5 | Each result links to the family card and shows how to make contact (family head's number, or the representative), per the chosen policy. | M |
| MAT-6 | Available to everyone, without login. | M |

### 3.8 Blood search (BLD)

| ID | Requirement | Pri |
| --- | --- | --- |
| BLD-1 | Pick a blood group and a village; show donors in that village first, then neighbouring villages, then the rest, grouped by distance band. | M |
| BLD-2 | "Also show compatible donors" option uses red-cell compatibility (e.g. for B+: B+, B−, O+, O−). | M |
| BLD-3 | Only members who opted in as donors and are 18–65 are shown. | M (safeguard) |
| BLD-4 | Each donor shows a Call button with the number allowed by policy. | M |
| BLD-5 | Home page quick link opens blood search directly; each group has a shareable link (`/blood?g=B%2B&v=12`). | M |
| BLD-6 | A short note: confirm with a hospital or blood bank; the samaj does not verify medical fitness. | M |
| BLD-7 | Donor can mark "donated on" date to be hidden for 90 days. | C |

### 3.9 Public change requests (REQ)

| ID | Requirement | Pri |
| --- | --- | --- |
| REQ-1 | Anyone can request: add a member to a family, edit a member, remove a member (with reason), edit family details, or add a new family. | M |
| REQ-2 | Before editing an existing family, the requester verifies with a one-time code sent to a mobile number already on that family's record ([05](05-identity-verification.md)). | M |
| REQ-3 | A new family verifies the mobile number they enter, and the request is flagged for a representative call before approval. | M |
| REQ-4 | The requester states who they are (pick from the family's members or type a name) and their relation. | M |
| REQ-5 | Removal requires a reason: death, married into another family (with that family's code if in the samaj), moved out of samaj, duplicate, other. Death and marriage keep the record with a status instead of deleting it. | M |
| REQ-6 | The form uses dropdowns and date pickers wherever possible; every field has a Gujarati label, an example and simple validation messages. | M |
| REQ-7 | The requester agrees to the privacy note and confirms opt-ins (matrimony, blood donor) for each adult member. | M |
| REQ-8 | After sending, the requester gets a reference number and can check its status (pending, approved, rejected with reason) by reference number plus OTP. | M |
| REQ-9 | Optional SMS/WhatsApp message when the request is decided. | C |
| REQ-10 | One pending request per family at a time; a second one is merged or waits. | S |
| REQ-11 | Rate limits: max 3 OTPs per number per hour, max 10 per IP per hour; CAPTCHA after repeated failures. | M |

### 3.10 Executive data entry (EXE)

| ID | Requirement | Pri |
| --- | --- | --- |
| EXE-1 | Executives log in with phone OTP or email + password (admin creates their account; no public sign-up). | M |
| EXE-2 | The family form follows the paper form: family section, a member table (starts with 9 rows, can add more), footer (collected by, date, signed form on file). | M |
| EXE-3 | On phones the member table becomes one card per member with the same fields in the same order. | M |
| EXE-4 | Save as draft, resume later, submit for approval. | M |
| EXE-5 | Duplicate check before submit: same head name + village, or same mobile number, shows possible matches. | M |
| EXE-6 | Executives can search all families (including non-public fields) only within their village scope, if set. | S |
| EXE-7 | Executives can upload a photo/scan of the signed paper form, stored privately. | S |
| EXE-8 | Executives see the status of their own submissions. | M |
| EXE-9 | Works on a weak connection: autosave every field locally; retry on reconnect. | S |

### 3.11 Admin (ADM)

| ID | Requirement | Pri |
| --- | --- | --- |
| ADM-1 | Admins log in with email + password and a second factor (phone OTP or authenticator app). | M |
| ADM-2 | Approval queue of all pending requests with filters (kind, village, source, age). | M |
| ADM-3 | Request view shows current values and proposed values side by side, with changes highlighted, plus requester name, verified phone (masked), verification method and source. | M |
| ADM-4 | Approve, reject with reason, or send back "needs info". Approving applies all items in one transaction. | M |
| ADM-5 | If the family changed since the request was made (version mismatch), the admin must review again before approving. | M |
| ADM-6 | Every approved change records the approving admin and time; the public family card shows "Last updated on DATE" and admins see "approved by NAME". | M |
| ADM-7 | Multiple admins: a request locked by one admin shows "being reviewed by NAME" to the others. Optional two-admin approval for removals. | S |
| ADM-8 | Manage events, programs, carousel, villages, zones, representatives, site text. | M |
| ADM-9 | Manage staff: add/deactivate executives and admins, set village scope. | M |
| ADM-10 | Audit log viewer with filters; export of the audit log. | S |
| ADM-11 | Export the member directory (CSV, printable sheets) only by admins, recorded in the audit log. | S |
| ADM-12 | Merge duplicate families; move a member between families (marriage). | S |

---

## 4. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-1 | Performance | Home page under 300 KB before photos on first load; usable (first content painted) within 3 s on a slow 3G/4G phone connection; carousel images lazy-loaded, WebP, ≤ 200 KB each. |
| NFR-2 | Performance | Search results return within 1.5 s for 50,000 members. |
| NFR-3 | Devices | Works on Android 8+ Chrome, iOS 14+ Safari, and current desktop browsers; works from 320 px wide. |
| NFR-4 | Accessibility | WCAG 2.1 AA: contrast 4.5:1, tap targets ≥ 48 px, base font 18 px on phones, labels on every input, works with screen readers and keyboard. |
| NFR-5 | Usability | A first-time villager can find a representative in under 30 s and send an add-member request in under 5 minutes, unaided (tested with real users, see [10](10-test-plan.md)). |
| NFR-6 | Language | Gujarati renders with a Gujarati web font (e.g. Noto Sans Gujarati, Hind Vadodara) with system fallback; no broken conjuncts. |
| NFR-7 | Security | HTTPS only; row-level security on every table; the public role can call only the public search and request functions; no service keys in the browser. |
| NFR-8 | Security | Staff accounts: no public sign-up, strong passwords, second factor for admins, session timeout 12 h. |
| NFR-9 | Privacy | Field-level visibility as in [08](08-privacy-and-consent.md); no bulk export for the public; scraping limits. |
| NFR-10 | Availability | 99% monthly on free or low-cost hosting; daily database backup kept 30 days. |
| NFR-11 | Auditability | Every data change is traceable to a request, requester, verification and approving admin. Audit log is append-only. |
| NFR-12 | Maintainability | Content (events, programs, villages, representatives) editable by admins without code changes. |
| NFR-13 | Cost | Running cost near zero apart from SMS for OTP; target under ₹1,000 a month at expected volume (to be confirmed with the chosen SMS provider). |
| NFR-14 | Offline/poor network | Static pages cached for repeat visits (service worker); forms keep entered data if the connection drops. |
| NFR-15 | SEO and sharing | Public pages have titles and descriptions in Gujarati, and WhatsApp link previews. Member pages are not indexed by search engines (`noindex`). |

## 5. Constraints and assumptions

- Hosting stays free or very cheap (GitHub Pages or Cloudflare Pages for the front end, Supabase free tier for data).
- Expected scale: 48 active villages, roughly 5,000–15,000 families and 20,000–60,000 members (to be confirmed). Peak traffic around events.
- The map is a single image provided by the samaj, not a live map.
- Representatives have agreed to have their phone numbers shown publicly.
- SMS OTP in India needs a sender ID and message template registered on the telecom DLT platform, which takes some days; plan for it.
- Legal: personal data of members falls under India's Digital Personal Data Protection Act, 2023 and its rules. The samaj should take a short legal opinion before launch (see [08](08-privacy-and-consent.md)).

## 6. Traceability to Dev's requirements

| Dev's requirement | Covered by |
| --- | --- |
| Usable by non-technical villagers and tier-2/3 city users | NFR-4, NFR-5, [02 · UX](02-ux-and-information-architecture.md) |
| Gujarati default, English toggle on every page | LANG-1…LANG-5 |
| Mobile first, then desktop | NFR-3, [02](02-ux-and-information-architecture.md) |
| Carousel first on landing page | HOME-1, HOME-2 |
| 2–3 upcoming and past events, link to events page | HOME-3, EVT-* |
| 1–2 expandable program cards, link to programs page | HOME-4, PRG-* |
| Map of villages (96 originally, 48 active now), select village/zone, see representative | HOME-5, VIL-* |
| Member list preview, link to full list | HOME-6, DIR-* |
| Schema with family ID, matching the paper form | [03 · Data model](03-data-model.md) |
| Add/edit/remove without login, but confirm who is adding | REQ-*, [05](05-identity-verification.md) |
| Admin approval; show which admin approved | ADM-2…ADM-7, [06](06-change-request-workflow.md) |
| Executive login for data entry in paper-form format | EXE-* |
| Search by village → head → members, family card | DIR-1, DIR-2 |
| Matrimony-style search (girl, graduate, village, under 25) | MAT-* |
| Blood group search near my village, easy link on main page | BLD-*, HOME-8 |
| All searches open to anyone | MAT-6, DIR-*, BLD-* |
