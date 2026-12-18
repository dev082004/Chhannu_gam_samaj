# 08 · Privacy, consent and safety

Dev wants every search to be open to anyone. This document keeps that, says plainly where it creates risk, and proposes safeguards. **The choices marked "Decision" are for Dev and the samaj's office bearers**; they are collected in [13 · Open decisions](13-open-decisions.md).

This is not legal advice. Before launch, the samaj should get a short opinion from a lawyer familiar with India's **Digital Personal Data Protection Act, 2023 (DPDP Act)** and its rules.

---

## 1. Why this needs care

The directory holds, for tens of thousands of people: names, family links, ages, marital status, education, occupation, villages, blood groups, and the paper form also collects phone numbers, home addresses and email. If all of that is searchable by anyone on the internet:

| Risk | Example | Who is most affected |
| --- | --- | --- |
| **Harassment and stalking** | Search "girl, unmarried, under 25, village XYZ" returns names and family details that a stranger can use to find and contact young women | Young unmarried women |
| **Fraud and scams** | Lists of names + phone numbers + family relations are valuable to callers who pretend to be a relative or an official | Elderly members |
| **Data scraping and resale** | A bot copies the whole directory in a day | Everyone |
| **Blood-donor misuse** | Donor numbers used for spam, or donors pressured repeatedly | Donors |
| **Children's data** | Dev's own example is adding a newborn son; minors' details need extra protection by law | Children |
| **Legal exposure** | The DPDP Act expects consent for a specific purpose, extra care for children's data, and a way for people to see, correct and erase their data | The samaj / trust as the "data fiduciary" |
| **Family disagreements** | One relative publishes details another relative wanted private | Families |

## 2. Principles applied

1. **Purpose:** the data is collected to keep the samaj connected, inform members, support welfare programs, help with matrimony introductions and blood emergencies. Each public use is tied to one of these.
2. **Consent by the family**, recorded per adult member for matrimony and blood listings, and by a parent or guardian for children.
3. **Show the minimum** publicly; keep contact details behind a deliberate tap, a rate limit or the representative.
4. **Easy to correct or remove**, through the same request flow.
5. **Nothing sold or shared** outside the samaj.

## 3. Proposed field visibility

| Field | Public (anyone) | Verified requester (own family) | Executive | Admin |
| --- | --- | --- | --- | --- |
| Family code, village, zone | ✓ | ✓ | ✓ | ✓ |
| Member name, relation to head, gender | ✓ | ✓ | ✓ | ✓ |
| Age | ✓ (as age, not birth date) | ✓ | ✓ | ✓ |
| Birth date | ✗ | ✓ | ✓ | ✓ |
| Marital status | ✓ for adults; hidden for minors | ✓ | ✓ | ✓ |
| Vatan, mosal | ✓ | ✓ | ✓ | ✓ |
| Education level + detail | ✓ | ✓ | ✓ | ✓ |
| Occupation category + detail | ✓ | ✓ | ✓ | ✓ |
| Work address | ✗ (city only) | ✓ | ✓ | ✓ |
| Blood group | ✓ on family card; in blood search only if opted in | ✓ | ✓ | ✓ |
| Family mobile numbers | ✗ (see contact policy) | ✓ | ✓ | ✓ |
| Landline, email, full home address | ✗ | ✓ | ✓ | ✓ |
| Photo | ✗ unless family opts in for matrimony (Decision) | ✓ | ✓ | ✓ |
| Children under 18 | name, relation and gender only; no age or education publicly (Decision) | ✓ | ✓ | ✓ |
| Deceased members | ✗ (kept for history) | ✓ | ✓ | ✓ |

## 4. Opt-ins (recorded per member)

- **Show in matrimony search** (`show_in_matrimony`): off by default. Can be turned on only for adults (18+ women, 21+ men), unmarried/widowed/divorced. The family (or the member) chooses it in the request form or on the paper form during collection. *Decision: default off (recommended) or default on for all eligible members.*
- **Blood donor** (`blood_donor_opt_in`): off by default; on for members who agree to be called for blood. Age 18–65 only.
- **Show my own number** (`show_phone`): for adult members who want their own mobile shown in blood search or matrimony instead of the family head's.

Opt-ins are added to the paper form layout for the next collection round as a small tick column, so executives can record them.

## 5. Contact policy options (Decision)

How does someone who found a match or a donor get in touch?

| Option | Matrimony | Blood | Pros | Cons |
| --- | --- | --- | --- | --- |
| **1. Through the representative** | Contact button shows the village representative | Donor's number shown | Safest for matrimony; representative knows families | More work for representatives |
| **2. Family head's number, revealed on tap** (recommended for matrimony) | Masked number, "Show number" reveals it; each reveal logged and limited to 10 a day per device | Donor's own number if `show_phone`, else head's | Direct, matches how introductions happen today | Numbers can still be collected slowly |
| **3. Numbers shown openly** | Head's number on the card | Donor's number on the card | Simplest | Highest scraping and harassment risk |

**Recommended:** option 2 for matrimony and option 3 for blood donors who opted in (speed matters in an emergency), with rate limits on both.

## 6. Children's data

- A parent or guardian (verified family requester, executive or admin) gives consent when adding a child; the form says so.
- Publicly, children show only name, relation and gender on the family card (Decision: or hide children from the public view entirely).
- Children never appear in matrimony or blood search.

## 7. Consent wording (draft)

Shown before sending a request or saving an executive entry, in Gujarati and English:

> હું ખાતરી આપું છું કે આ માહિતી સાચી છે અને પરિવારના સભ્યોની સંમતિથી આપું છું. નામ, ગામ, ઉંમર, શિક્ષણ અને વ્યવસાય જેવી માહિતી સમાજની વેબસાઇટ પર જાહેરમાં દેખાશે. ફોન નંબર અને સરનામું ફક્ત સમાજના અધિકૃત વ્યક્તિઓ જોઈ શકશે, સિવાય કે તમે અલગ પસંદગી કરો. તમે કોઈપણ સમયે માહિતી સુધારવા કે દૂર કરવા વિનંતી કરી શકો છો.
>
> I confirm this information is correct and given with the family members' consent. Details such as name, village, age, education and occupation will be public on the samaj website. Phone numbers and address are visible only to authorised samaj staff, unless you choose otherwise. You can ask to correct or remove the details at any time.

## 8. Rights and requests

- **See my data:** a verified requester sees their full family record.
- **Correct:** edit request.
- **Remove from public view:** a "hide this member from public search" request, approved by an admin, keeps the record for the samaj but removes it from public results.
- **Erase:** a remove request with reason "erase"; admin anonymises the record (keeps family structure, clears personal fields), except where the samaj must keep records for its own accounts (e.g. a scholarship paid).
- **Grievance contact:** a named person and phone/email on the privacy page, as the DPDP Act expects.

## 9. Security measures

- Data in Supabase (encrypted at rest by the provider), HTTPS everywhere.
- Row-level security; the public cannot read tables directly ([04](04-roles-and-permissions.md)).
- Staff second factor; deactivation on leaving.
- Paper-form scans in a private storage bucket, signed URLs for admins only.
- Daily backups; backups encrypted; access limited to Dev and one office bearer.
- Rate limits and scraping alerts ([07](07-search-design.md#5-anti-scraping)).
- Breach plan: who to call, how to inform families, and the authority notification the DPDP Act requires.

## 10. Data retention

- Live data: kept while the family is part of the samaj.
- Rejected requests: deleted after 1 year.
- Verification records: 1 year.
- Audit log: kept for 8 years (useful for trust records), then reviewed.
- Paper forms: kept by the samaj office as today; scans follow the same rule.
