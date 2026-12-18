# 13 · Open decisions

Questions for Dev and the samaj's office bearers. Each has a recommended answer so work can start; change any of them and the docs will be updated.

| # | Question | Recommended | Affects |
| --- | --- | --- | --- |
| D1 | Should matrimony listing be **opt-in per member** (off unless the family ticks it) or on for every eligible adult? | Opt-in | [08 §4](08-privacy-and-consent.md#4-opt-ins-recorded-per-member), MAT-3 |
| D2 | How does someone contact a matrimony match: through the representative, the family head's number revealed on tap, or numbers shown openly? | Head's number revealed on tap, logged and rate-limited | [08 §5](08-privacy-and-consent.md#5-contact-policy-options-decision) |
| D3 | Should blood donors be opt-in, with their number shown openly in blood search? | Yes, opt-in; number shown to speed up emergencies | BLD-3, BLD-4 |
| D4 | How much of children (under 18) should the public see: name, relation and gender only, or nothing? | Name, relation, gender only | [08 §6](08-privacy-and-consent.md#6-childrens-data) |
| D5 | Is there budget for SMS codes (small monthly amount + one-time DLT registration), and in whose name should the sender ID be registered (the trust or Dev)? | Yes, in the trust's name | [05](05-identity-verification.md) |
| D6 | Should executives' entries wait for admin approval like public requests, or may trusted executives publish directly? | Wait for approval; allow direct publishing per person later if admins are overloaded | [04](04-roles-and-permissions.md), EXE-* |
| D7 | Should removals (and changes to a family's registered mobile) need a second admin's approval? | Yes, once there are 2+ active admins | ADM-7, [06 §4](06-change-request-workflow.md#4-multiple-admins) |
| D8 | Should the public family card show **which admin** approved the last change, or only the date? | Date only publicly; admin name visible to staff | ADM-6 |
| D9 | Who can add or remove admins: any admin, or only 1–2 named office bearers? | Only 2 named office bearers | [04 §1](04-roles-and-permissions.md#1-roles) |
| D10 | Which towns have zones, and what are the zone boundaries? | — (samaj to provide) | VIL-2 |
| D11 | Are photos of members allowed in matrimony results? | No in version 1 | [08 §3](08-privacy-and-consent.md#3-proposed-field-visibility) |
| D12 | Should the next paper-form round add columns for gender and opt-ins (matrimony, blood donor)? | Yes | [03 §1.4](03-data-model.md#14-fields-the-form-does-not-have-but-the-website-needs) |
| D13 | Hosting: GitHub Pages (as planned earlier) or Cloudflare Pages (adds free CAPTCHA and header control)? | Cloudflare Pages | [09](09-architecture-and-tech-stack.md) |
| D14 | Custom domain for the samaj? | Yes, if the trust can own it | [11](11-deployment-and-maintenance.md) |
| D15 | Who is the named privacy/grievance contact on the website? | An office bearer, not Dev personally | [08 §8](08-privacy-and-consent.md#8-rights-and-requests) |
| D16 | Which 48 villages are active, and what happens to families registered in the 48 inactive villages: move them to an active village, or keep them under their old village (shown only by family code and name search)? | Keep all 96 on record; samaj to give the active list and say, for each inactive village, which active village its families now belong to | [03](03-data-model.md#31-places), VIL-1 |

## Decided

| # | Question | Decision | Where |
| --- | --- | --- | --- |
| D18 | Member ID format | 7 digits: 2-digit village, 3-digit family, 2-digit member. Never reused. (Dev, Dec 18) | [03 §3a](03-data-model.md#3a-member-and-family-ids-as-built) |
| D19 | What happens to a member's code after marriage or a move to another samaj family? | A new record and new code in the new family; the old record stays as `moved_out` and the two are linked. (Dev, Dec 18) | [03 §3a](03-data-model.md#3a-member-and-family-ids-as-built) |
| D20 | Verification by WhatsApp | Not built for now; the representative call-back is used. (Dev, Dec 18) | [05](05-identity-verification.md) |
| D17 | Show the 48 active villages or the original 96? | Only the 48 active, everywhere on the public site, with no mention of the 96. Inactive villages stay in the database, turned off, so older records keep their names. (Dev, Dec 18) | HOME-5, [02 §6.3](02-ux-and-information-architecture.md#63-villages-and-representatives) |
| D21 | Who manages events, programs and other site content? | Admins, from the Content page: create, edit and delete every event (with photos) and program (with contacts), home photos, representatives, villages and site text. (Dev, Dec 18) | [04](04-roles-and-permissions.md), [README](../README.md) |
