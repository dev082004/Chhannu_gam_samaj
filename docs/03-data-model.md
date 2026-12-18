# 03 · Data model and schema

This is the database design for families, members, villages, representatives, events, programs and the change-request workflow.

> **As built (Dec 2026):** the site runs on Cloudflare D1 (SQLite), not PostgreSQL. The real schema is in [`db/migrations/`](../db/migrations/); where this page and the migrations differ, the migrations are right. Section 3a below gives the ID scheme as built.

It was first written for PostgreSQL (Supabase). Column names are English; every user-visible label has Gujarati and English text in the app.

---

## 1. The paper form

The samaj collects data on **શ્રી છન્નુ ગામ કડવા પાટીદાર કેળવણી સંસ્થા, ભરૂચ – કૌટુંબિક માહિતી પત્રક** (family information form). The schema keeps every field on it, so any family can be printed back in the same layout.

### 1.1 Family section (top of the form)

| Form label (Gujarati) | English | Column |
| --- | --- | --- |
| કુટુંબના વડાનું નામ | Name of head of family | `families.head_member_id` → `members.full_name_gu` |
| પુરુ સરનામું | Full address | `families.address_line` |
| ફોન નં. | Phone (landline) | `families.landline` |
| મો. નં. | Mobile no. | `family_contacts.phone` (one or more, one marked primary) |
| મુ.પો. | Village / post office | `families.post_office` |
| તા. | Taluka | `families.taluka` |
| જી. | District | `families.district` |
| ઈ-મેઈલ | Email | `family_contacts.email` |
| — (implied) | Which of the 48 active villages the family belongs to | `families.village_id` (+ `zone_id` for big towns) |

### 1.2 Member table (rows 1–9 on the form)

| Form column | English | Column |
| --- | --- | --- |
| અ.નં. | Serial no. | `members.serial_no` (order within the family; head = 1) |
| કુટુંબના સભ્યોનું નામ (કુટુંબના વડા સાથે) | Member name (including the head) | `members.full_name_gu`, `members.full_name_en` |
| કુટુંબના વડા સાથેનો સંબંધ | Relation to head | `members.relation_to_head` (fixed list) |
| જન્મ તારીખ / ઉંમર | Birth date / age | `members.birth_date` (preferred) or `members.birth_year` + `birth_date_is_estimated` |
| પરણિત / અપરણિત | Married / unmarried | `members.marital_status` |
| વતનનું ગામ | Native village | `members.vatan_village_id` (or `vatan_text` if outside the samaj's 96 villages) |
| મોસાળનું ગામ | Maternal village | `members.mosal_village_id` (or `mosal_text`) |
| શૈક્ષણિક લાયકાત | Educational qualification | `members.education_level` (fixed list) + `education_detail` (free text, e.g. "B.Com", "M.Sc Chemistry") |
| બ્લડ ગ્રુપ | Blood group | `members.blood_group` |
| વ્યવસાય હોદો / સરનામું | Occupation, post / address | `members.occupation_category` + `occupation_detail` (designation, employer) + `work_location` |

### 1.3 Footer

| Form label | English | Column |
| --- | --- | --- |
| માહિતી મેળવનાર પ્રતિનિધીનું નામ | Name of the representative who collected the information | `family_forms.collected_by_name` / `collected_by_user_id` |
| તારીખ | Date | `family_forms.collected_on` |
| કુટુંબના વડાની સહી | Head of family's signature | `family_forms.signed_paper_on_file` (yes/no) + optional scan in storage |

The signature itself stays on paper. The system records that a signed form exists and, if the samaj wants, keeps a scan with restricted access.

### 1.4 Fields the form does not have but the website needs

| Field | Why | Proposal |
| --- | --- | --- |
| **Gender** | Matrimony search ("girl") | `members.gender`; pre-filled from relation (son → male, daughter → female, wife → female), editable |
| **Family ID** | Dev asked for one to rebuild families | `families.family_code` (5 digits) and `members.member_code` (7 digits); see section 3a |
| **Living / deceased** | Remove requests for a death should not erase history | `members.status` = `active`, `deceased`, `moved_out`, `merged` |
| **Current city** | Blood search "near me" and matrimony | `members.current_village_id` or `current_city_text` |
| **Visibility and opt-ins** | Privacy safeguards | `members.show_in_matrimony`, `members.blood_donor_opt_in`, `members.show_phone` (see [08](08-privacy-and-consent.md)) |
| **Photo** (optional) | Matrimony cards | `members.photo_path`, admin-moderated, off by default |

---

## 2. Entity relationship diagram

```mermaid
erDiagram
  TALUKAS ||--o{ VILLAGES : contains
  VILLAGES ||--o{ ZONES : "has (big towns)"
  VILLAGES ||--o{ REPRESENTATIVES : "served by"
  ZONES ||--o{ REPRESENTATIVES : "served by"
  VILLAGES ||--o{ FAMILIES : "home of"
  ZONES |o--o{ FAMILIES : "home of"
  FAMILIES ||--|{ MEMBERS : has
  FAMILIES ||--o{ FAMILY_CONTACTS : "reached at"
  FAMILIES ||--o{ FAMILY_FORMS : "paper forms"
  MEMBERS }o--o| VILLAGES : "vatan / mosal"
  FAMILIES ||--o{ CHANGE_REQUESTS : "about"
  MEMBERS |o--o{ CHANGE_REQUESTS : "about"
  CHANGE_REQUESTS ||--o{ CHANGE_REQUEST_ITEMS : contains
  CHANGE_REQUESTS }o--o| STAFF : "reviewed by"
  CHANGE_REQUESTS }o--o| VERIFICATIONS : "verified by"
  STAFF ||--o{ AUDIT_LOG : "acted"
  EVENTS ||--o{ EVENT_PHOTOS : has
  PROGRAMS ||--o{ PROGRAM_CONTACTS : has
```

`STAFF` is the list of people with logins (admins and executives). The public never has a row there.

---

## 3. Tables

Types are PostgreSQL. `gu`/`en` pairs hold Gujarati and English text. `created_at`/`updated_at` timestamps are on every table and omitted below.

### 3.1 Places

**talukas** — `id smallint pk`, `name_gu`, `name_en`, `district_gu`, `district_en`.

**villages** — all 96 original villages of the samaj, with 48 marked active today, plus "other" places used for vatan/mosal/current city if needed. Inactive villages are kept, not deleted, because older records and vatan/mosal details still point to them.

| Column | Type | Notes |
| --- | --- | --- |
| id | smallint pk | 1–96 for samaj villages, matching the map numbering |
| name_gu, name_en | text | |
| taluka_id | smallint fk | |
| is_samaj_village | boolean | true for the 96 original villages |
| is_active | boolean | true for the 48 active villages; only these appear in selectors, the map and new-family entry |
| inactive_since | date null | optional, when the village stopped being active |
| merged_into_village_id | smallint null | optional, if an inactive village's families now belong to an active one |
| has_zones | boolean | true for big towns |
| map_x, map_y | numeric | optional, position on the map image (0–1) for a tappable marker |
| neighbours | smallint[] | ids of nearby villages, for "near my village" search; set by admin |
| lat, lng | numeric | optional, to compute distance if neighbours are not set |

**zones** — `id`, `village_id fk`, `name_gu`, `name_en`, `area_description_gu/en` (which streets or societies belong to it), `sort_order`.

**representatives** — static contact list.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid pk | |
| village_id | smallint fk | |
| zone_id | smallint fk null | set for zone representatives |
| name_gu, name_en | text | |
| role_gu, role_en | text | e.g. પ્રમુખ (president), પ્રતિનિધિ |
| phone, whatsapp | text | shown publicly, with the representative's consent |
| photo_path | text null | |
| sort_order | smallint | |
| active | boolean | |

### 3.2 Families and members

**families**

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid pk | internal |
| family_code | text unique | public family ID, 5 digits, e.g. `47123` (village 47, family 123); never reused |
| village_id | smallint fk | samaj village the family belongs to |
| zone_id | smallint fk null | for big towns |
| head_member_id | uuid fk null → members | set after the head row exists |
| address_line | text | full address (પુરુ સરનામું) |
| post_office, taluka, district | text | as written on the form |
| pincode | text null | |
| landline | text null | |
| status | text | `active`, `merged`, `archived` |
| merged_into_family_id | uuid null | when two records are the same family |
| live_version | int | increases on every approved change |

**family_contacts** — `id`, `family_id fk`, `kind` (`mobile`, `email`), `value` (E.164 phone or lower-case email), `member_id fk null` (whose number), `is_primary boolean`, `verified_at timestamptz null` (last successful OTP), `can_verify boolean` (may be used for the identity check). Unique on (`family_id`, `kind`, `value`).

**members**

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid pk | |
| family_id | uuid fk | |
| serial_no | smallint | order on the form; head = 1 |
| full_name_gu | text not null | as written in Gujarati |
| full_name_en | text null | transliteration for English view and search |
| relation_to_head | text | from list: `self`, `wife`, `husband`, `son`, `daughter`, `daughter_in_law`, `son_in_law`, `grandson`, `granddaughter`, `father`, `mother`, `brother`, `sister`, `brother_wife`, `nephew`, `niece`, `other` |
| gender | text | `male`, `female`, `other` |
| birth_date | date null | |
| birth_year | smallint null | when only age is known |
| birth_date_is_estimated | boolean | true when derived from age |
| marital_status | text | `unmarried`, `married`, `widowed`, `divorced`, `separated`; the form has only the first two, the others are optional |
| vatan_village_id / vatan_text | smallint fk / text | one of the two |
| mosal_village_id / mosal_text | smallint fk / text | one of the two |
| education_level | text | `none`, `primary`, `secondary`, `higher_secondary`, `diploma`, `graduate`, `postgraduate`, `doctorate`, `professional` (CA, MBBS, etc.) |
| education_detail | text | e.g. "B.E. Civil" |
| blood_group | text null | `A+ A- B+ B- AB+ AB- O+ O-` or `unknown` |
| occupation_category | text | `student`, `farming`, `business`, `private_job`, `government_job`, `professional`, `homemaker`, `retired`, `other` |
| occupation_detail | text | designation, employer, business name |
| work_location | text | |
| current_village_id / current_city_text | | where they live now |
| status | text | `active`, `deceased`, `moved_out` (e.g. married into another family), `removed` |
| moved_to_family_id | uuid null | when a daughter marries within the samaj, links to her new family |
| show_in_matrimony | boolean default false | opt-in, only for adults |
| blood_donor_opt_in | boolean default false | opt-in to appear in blood search with contact |
| show_phone | boolean default false | whether a member-specific number may be shown |
| photo_path | text null | |

Rules enforced in the database:
- Each family has exactly one active member with `relation_to_head = 'self'`, and `families.head_member_id` points to it.
- `serial_no` is unique within a family.
- `show_in_matrimony` can be true only when the member is 18 or older (female) / 21 or older (male), the legal marriage ages in India, and `marital_status <> 'married'`.
- Age is never stored; it is computed from `birth_date` or `birth_year` so it stays right every year.

**family_forms** — one row per paper form received: `id`, `family_id`, `collected_by_name`, `collected_by_user_id fk staff null`, `collected_on date`, `signed_paper_on_file boolean`, `scan_path text null` (private storage), `change_request_id fk`.

### 3.3 Staff (logins)

**staff** — `user_id uuid pk → auth.users`, `display_name`, `role` (`admin`, `executive`), `phone`, `active boolean`, `village_scope smallint[] null` (optional: executives limited to some villages), `can_publish_directly boolean default false` (see [13](13-open-decisions.md)).

### 3.4 Change requests (the approval workflow)

Every change to families or members, from anyone, goes through here first. Nothing writes to `families`/`members` directly except the approval function.

**change_requests**

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid pk | |
| ref_no | text unique | short reference shown to the requester, e.g. `R-26-04821` |
| kind | text | `new_family`, `add_member`, `edit_member`, `remove_member`, `edit_family` |
| family_id | uuid null | null for `new_family` until approved |
| source | text | `public`, `executive`, `admin` |
| requester_name | text | who the requester says they are |
| requester_member_id | uuid null | when they picked themselves from the family |
| requester_phone | text | the number that was verified |
| verification_id | uuid fk null | link to the OTP or other check |
| verification_method | text | `sms_otp`, `email_otp`, `representative_call`, `staff_login` |
| submitted_by_user_id | uuid null | executive or admin who entered it |
| base_version | int | `families.live_version` when the request was made, to detect conflicts |
| note | text | reason, e.g. "Born on 12-12-2026", "Died", "Married into family 12044" |
| status | text | `draft`, `pending`, `needs_info`, `approved`, `rejected`, `withdrawn`, `superseded` |
| reviewed_by | uuid fk staff null | the approving or rejecting admin |
| reviewed_at | timestamptz | |
| review_note | text | reason shown to the requester on rejection |
| consent_given | boolean | requester confirmed the details may be published as per the privacy note |

**change_request_items** — the actual changes, one row per member or family affected:
`id`, `change_request_id`, `target` (`family` or `member`), `member_id null` (null when adding), `action` (`insert`, `update`, `remove`), `payload jsonb` (new values, same shape as the table), `previous jsonb` (values at submit time, for the side-by-side view).

A paper form with 6 members becomes one `new_family` request with 1 family item and 6 member items, approved in one step.

**verifications** — `id`, `channel` (`sms`, `email`, `call`), `destination_hash` (hashed phone/email), `family_id`, `purpose`, `created_at`, `verified_at`, `attempts`, `ip_hash`, `verified_by_staff_id null` (for representative calls). OTP values themselves are held by the auth provider, not stored here.

**audit_log** — append-only history of everything that changed:
`id bigserial`, `at timestamptz`, `actor_type` (`admin`, `executive`, `system`), `actor_id`, `action` (`approve`, `reject`, `edit_content`, `login`, `export`…), `entity` (`member`, `family`, `event`…), `entity_id`, `change_request_id null`, `before jsonb`, `after jsonb`. No updates or deletes allowed, even for admins.

### 3.5 Content

**events** — `id`, `slug`, `title_gu/en`, `type` (`meeting`, `festival`, `felicitation`, `health_camp`, `other`), `starts_at`, `ends_at`, `venue_gu/en`, `village_id null`, `map_url`, `summary_gu/en`, `body_gu/en` (markdown), `minutes_gu/en` (for past meetings, optional), `cover_photo`, `published boolean`, `show_on_home boolean`.

**event_photos** — `id`, `event_id`, `path`, `caption_gu/en`, `sort_order`.

**programs** — `id`, `slug`, `title_gu/en`, `category` (`education`, `medical`, `felicitation`, `financial_aid`, `other`), `summary_gu/en`, `eligibility_gu/en`, `benefits_gu/en`, `how_to_apply_gu/en`, `documents_gu/en`, `deadline date null`, `status` (`open`, `closed`, `always_open`), `show_on_home`, `sort_order`, `published`.

**program_contacts** — `program_id`, `name_gu/en`, `phone`, `role_gu/en`.

**carousel_slides** — `id`, `image_path`, `caption_gu/en`, `link_url null`, `sort_order`, `active`.

**site_settings** — key/value for about text, contact details, social links, map image path.

---

## 3a. Member and family IDs (as built)

Dev asked for a 7-digit person ID: the first 2 digits are the village, the next 3 the family within that village, and the last 2 the member within that family.

| Code | Digits | Example | Meaning |
| --- | --- | --- | --- |
| `villages.id` | 2 (01 to 99) | `47` | village number from the village list |
| `families.family_code` | 5 | `47123` | village 47, family 123 |
| `members.member_code` | 7 | `4712301` | family 47123, member 01 (the head is usually 01) |

How codes are given out:
- Codes are made only when an admin approves a request (or an executive with publish rights saves a paper form). The next family number is the highest in that village plus one; the next member number is the highest in that family plus one.
- A code is never reused, even after a member dies, moves out or is removed. A gap in the numbers is normal.
- Internally every row also has a random UUID. Links between tables use the UUID, so a code can be shown publicly without exposing anything else.

Limits that follow from the format: 99 villages, 999 families per village and 99 members per family. The approval step refuses to go past them and shows an error instead of wrapping round. With 96 villages and about 60,000 members this fits, but a large village with more than 999 families over the years would need a wider format (for example 8 digits) before it reaches the limit.

**Marriage or moving to another family (decided by Dev, Dec 18):** the person gets a new record and a new code in the new family. The old record stays, marked `moved_out`, so history and old printed forms still make sense. How it works:
- When a family adds the person (or a new family lists them), the form has an optional box for their old 7-digit member number. On approval the new record gets `previous_member_id` (the old record) and the old record gets `status = 'moved_out'` and `moved_to_family_id` (the new family). The old family's version number goes up, so any request prepared against it is checked again.
- When the old family reports the person as "married into another family", it may give the new family's 5-digit number, which fills `moved_to_family_id`.
- The review page shows the name and family behind each number, so the admin can check it is the right person. A number that does not exist, or points to the same family, stops the approval with a message.
- Migration `0004_member_moves.sql` adds `members.previous_member_id`.

## 4. Public views (what search can see)

The public never reads the tables directly. It reads views or functions that return only the permitted columns (see [04 · Roles](04-roles-and-permissions.md) and [08 · Privacy](08-privacy-and-consent.md)).

| View / function | Returns |
| --- | --- |
| `public_families(village_id, zone_id, q, page)` | family code, head's name, village, zone, number of active members |
| `public_family_detail(family_code)` | each active member: name, relation, age (computed, not birth date), gender, marital status, vatan, mosal, education level and detail, blood group, occupation category and detail. No phone, email, address or birth date. |
| `public_matrimony_search(filters, page)` | members with `show_in_matrimony = true` only: name, age, village, vatan, mosal, education, occupation, family code. Contact: family head's primary mobile, masked, or the village representative, as decided in [13](13-open-decisions.md). |
| `public_blood_search(blood_group, village_id, include_compatible, page)` | members with `blood_donor_opt_in = true`: name, blood group, village, current city, family code, distance band, and a contact number per the decision in [13](13-open-decisions.md). |

All public functions cap page size (e.g. 25 rows) and are rate limited (see [09](09-architecture-and-tech-stack.md)).

---

## 5. SQL sketch

The original PostgreSQL sketch is kept below for reference. The built schema is in `db/migrations/` (SQLite for D1). Key parts of the sketch:

```sql
create table public.families (
  id              uuid primary key default gen_random_uuid(),
  family_code     text unique not null,
  village_id      smallint not null references public.villages(id),
  zone_id         smallint references public.zones(id),
  head_member_id  uuid,
  address_line    text,
  post_office     text,
  taluka          text,
  district        text,
  pincode         text,
  landline        text,
  status          text not null default 'active' check (status in ('active','merged','archived')),
  merged_into_family_id uuid references public.families(id),
  live_version    int not null default 1,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.members (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references public.families(id),
  serial_no        smallint not null,
  full_name_gu     text not null check (char_length(full_name_gu) between 2 and 120),
  full_name_en     text,
  relation_to_head text not null,
  gender           text check (gender in ('male','female','other')),
  birth_date       date,
  birth_year       smallint check (birth_year between 1900 and 2100),
  birth_date_is_estimated boolean not null default false,
  marital_status   text check (marital_status in ('unmarried','married','widowed','divorced','separated')),
  vatan_village_id smallint references public.villages(id),
  vatan_text       text,
  mosal_village_id smallint references public.villages(id),
  mosal_text       text,
  education_level  text,
  education_detail text,
  blood_group      text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-','unknown')),
  occupation_category text,
  occupation_detail   text,
  work_location    text,
  current_village_id smallint references public.villages(id),
  current_city_text  text,
  status           text not null default 'active'
                   check (status in ('active','deceased','moved_out','removed')),
  moved_to_family_id uuid references public.families(id),
  show_in_matrimony  boolean not null default false,
  blood_donor_opt_in boolean not null default false,
  show_phone         boolean not null default false,
  photo_path       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (family_id, serial_no)
);

alter table public.families
  add constraint families_head_fk foreign key (head_member_id) references public.members(id)
  deferrable initially deferred;

-- One active head per family.
create unique index members_one_head_per_family
  on public.members (family_id) where relation_to_head = 'self' and status = 'active';

-- Age is computed, never stored.
create or replace function public.member_age(m public.members)
returns int language sql stable as $$
  select case
    when m.birth_date is not null then extract(year from age(current_date, m.birth_date))::int
    when m.birth_year is not null then extract(year from current_date)::int - m.birth_year
  end;
$$;
```

Search indexes:

```sql
create extension if not exists pg_trgm;
create index members_name_trgm on public.members using gin (full_name_gu gin_trgm_ops);
create index members_name_en_trgm on public.members using gin (full_name_en gin_trgm_ops);
create index members_family on public.members (family_id) where status = 'active';
create index members_matrimony on public.members (gender, education_level, marital_status)
  where show_in_matrimony and status = 'active';
create index members_blood on public.members (blood_group) where blood_donor_opt_in and status = 'active';
create index families_village on public.families (village_id, zone_id) where status = 'active';
```

---

## 6. Moving the first-draft data

The first draft has `members(full_name, full_name_en, father_name, birth_year, village, location, blood_group)` with no families. If any real data was entered there:

1. Export it to CSV.
2. Group rows into families by father's name and village with an admin checking each group (no automatic merge).
3. Load through the executive form or an admin import, so every record goes through `change_requests` and is approved.

If the first draft only holds sample data, start fresh.

## 7. Rebuilding the paper form

`family_code` → family row + active members ordered by `serial_no` → printed in the paper-form layout (A4 landscape, Gujarati headings), with the footer showing the last `family_forms` entry. This lets the samaj print a family's sheet for the head to check and sign during the next survey round.
