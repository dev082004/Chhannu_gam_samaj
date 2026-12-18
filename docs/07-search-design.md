# 07 · Search design

Three public searches, all without login: **directory** (village → family → members), **matrimony-style** and **blood group**. All run through server functions that return only public fields ([08](08-privacy-and-consent.md)).

---

## 1. Directory search

**Inputs:** free text (name or family code), village, zone.

**Output:** families, each with the head first and members below.

```mermaid
flowchart LR
  Q[User picks village XYZ] --> F["public_families(village=XYZ)"]
  F --> L["List of families<br/>head name · family code · n members"]
  L -->|tap| D["public_family_detail(code)"]
  D --> C["Family card: each member's public fields"]
```

Behaviour:

- Village only → all families in that village, sorted by head's name (Gujarati collation).
- Text only → matches on any member's name (head or member) or family code; results grouped by family, the matching member highlighted.
- Village + text → both.
- Names match in Gujarati or English, partially and with small spelling differences (trigram similarity), so *પટેલ રમેશ*, *રમેશભાઈ*, *Ramesh* and *Rameshbhai* all find Rameshbhai Patel. Suffixes like *ભાઈ*, *બેન*, *કુમાર* are ignored when matching.
- Page size 25 families; "load more".

**Villages in filters.** Every village list on the public site, including native village (vatan) and maternal village (mosal), shows only the 48 active villages (Dev, Dec 18). Older records that point to an inactive village still show its name.

**Gujarati / English matching.** Each member stores `full_name_gu` and `full_name_en`. When English is missing, a transliteration is generated at approval time (rule-based Gujarati→Latin, e.g. using an ITRANS-style table) and stored in a hidden `search_name_latin` column, so English queries still match. Village names have curated English names.

## 2. Matrimony-style search (સગપણ શોધ)

**Filters**

| Filter | Control | Maps to |
| --- | --- | --- |
| Looking for: છોકરો / છોકરી | two big buttons | `gender` |
| Age from – to | two dropdowns (18–60) | computed from `birth_date` / `birth_year` |
| Marital status | chips; default *અપરણિત* (unmarried) | `marital_status` |
| Education: at least / exactly | dropdown of levels | `education_level` (ordered list) |
| Village (family's samaj village) | searchable dropdown of the 48 active villages, multi-select | `families.village_id` |
| Native village (vatan) | searchable dropdown | `vatan_village_id` |
| Maternal village (mosal) | searchable dropdown | `mosal_village_id` |
| Exclude same vatan as… (optional) | village dropdown | `vatan_village_id <> x` |
| Occupation | chips | `occupation_category` |
| Currently living in | searchable dropdown / text | `current_village_id`, `current_city_text` |

**Dev's example:** *a girl, graduate, from XYZ village, under 25* →
`gender = female AND education_level >= graduate AND village = XYZ AND age < 25 AND marital_status = unmarried AND show_in_matrimony`.

**Education ordering:** none < primary < secondary < higher_secondary < diploma < graduate < postgraduate < doctorate; `professional` (CA, MBBS, LLB…) is treated as ≥ graduate.

**Results:** cards with name, age, education (level + detail), occupation, village, vatan, mosal, family code, and a Contact button. Sorted by age ascending by default; can sort by village. Max 25 per page, 200 per search session.

**Safeguards built into this search** (details and alternatives in [08](08-privacy-and-consent.md)):

- Only members aged 18+ (women) / 21+ (men), not married, and opted in by their family.
- No photo by default; no phone number on the card, contact goes through the family head's number (revealed on tap and logged) or the representative.

## 3. Blood search (રક્તદાતા શોધ)

**Inputs:** needed blood group, the patient's or user's village, "include compatible groups" tick.

**Compatibility (red cells, donor → patient):**

| Patient needs | Compatible donors |
| --- | --- |
| O− | O− |
| O+ | O+, O− |
| A− | A−, O− |
| A+ | A+, A−, O+, O− |
| B− | B−, O− |
| B+ | B+, B−, O+, O− |
| AB− | AB−, A−, B−, O− |
| AB+ | all groups |

**"Near my village":** villages have an admin-maintained `neighbours` list and optional coordinates. Results come in bands:

1. Same village (and same zone first, for towns)
2. Neighbouring villages
3. Within 25 km (if coordinates exist)
4. Rest of the samaj

Members whose `current_village_id` or current city is in the band are included too, since a donor living in town is more useful than one registered in the village but living abroad.

**Results:** donor name, blood group (exact match first, then compatible), village, current place, Call button. Only opted-in donors aged 18–65. A banner reminds users to confirm with a blood bank.

**Easy access:** the home page quick link opens `/blood`; each group has a shareable URL such as `/blood?g=B%2B&v=47`, handy for WhatsApp groups during an emergency.

## 4. Performance

- PostgreSQL with `pg_trgm` indexes on names, partial indexes for matrimony and blood opt-ins ([03](03-data-model.md#5-sql-sketch)).
- Expected size (≈ 60,000 members) fits comfortably in Supabase's free tier; queries under 100 ms with indexes.
- The village list, zones and representatives are a small static JSON file cached by the browser.

## 5. Anti-scraping

Because everything is public, protect the data from bulk copying:

- Server-side page-size caps and per-IP rate limits (e.g. 60 searches per 10 minutes).
- No "export" for the public; no API key in the browser that can read tables directly.
- Contact numbers revealed one at a time on tap, each reveal counted and rate-limited.
- `noindex` on member pages so search engines don't list members.
- Alert admins when an IP hits limits repeatedly.

## 6. Ideas for later

- Saved searches with an SMS when a new match appears (needs a phone check).
- Voice search in Gujarati using the browser's speech input, for users who find typing hard.
