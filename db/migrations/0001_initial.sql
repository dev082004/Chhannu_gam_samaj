-- Channu Gam Samaj: initial schema for Cloudflare D1 (SQLite).
-- Mirrors docs/03-data-model.md. Ids are text UUIDs made by the app; times are ISO-8601 UTC text.

PRAGMA foreign_keys = ON;

-- ---------- Places ----------
CREATE TABLE talukas (
  id          INTEGER PRIMARY KEY,
  name_gu     TEXT NOT NULL,
  name_en     TEXT NOT NULL,
  district_gu TEXT NOT NULL DEFAULT '',
  district_en TEXT NOT NULL DEFAULT ''
);

-- All 96 original samaj villages (ids 1-96, matching the map numbering), 48 active today.
-- Villages outside the samaj (for vatan/mosal/current city) can be added with ids above 1000.
CREATE TABLE villages (
  id                     INTEGER PRIMARY KEY,
  name_gu                TEXT NOT NULL,
  name_en                TEXT NOT NULL,
  taluka_id              INTEGER REFERENCES talukas(id),
  is_samaj_village       INTEGER NOT NULL DEFAULT 1,
  is_active              INTEGER NOT NULL DEFAULT 1,
  inactive_since         TEXT,
  merged_into_village_id INTEGER REFERENCES villages(id),
  has_zones              INTEGER NOT NULL DEFAULT 0,
  map_x                  REAL,
  map_y                  REAL,
  neighbours             TEXT NOT NULL DEFAULT '[]', -- JSON array of village ids, for "near my village"
  lat                    REAL,
  lng                    REAL,
  updated_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX villages_active ON villages(is_active);

CREATE TABLE zones (
  id                  INTEGER PRIMARY KEY,
  village_id          INTEGER NOT NULL REFERENCES villages(id),
  name_gu             TEXT NOT NULL,
  name_en             TEXT NOT NULL,
  area_description_gu TEXT NOT NULL DEFAULT '',
  area_description_en TEXT NOT NULL DEFAULT '',
  sort_order          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE representatives (
  id         TEXT PRIMARY KEY,
  village_id INTEGER NOT NULL REFERENCES villages(id),
  zone_id    INTEGER REFERENCES zones(id),
  name_gu    TEXT NOT NULL,
  name_en    TEXT NOT NULL DEFAULT '',
  role_gu    TEXT NOT NULL DEFAULT '',
  role_en    TEXT NOT NULL DEFAULT '',
  phone      TEXT NOT NULL DEFAULT '',
  whatsapp   TEXT NOT NULL DEFAULT '',
  photo_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX representatives_village ON representatives(village_id, zone_id) WHERE active = 1;

-- ---------- Families and members ----------
CREATE TABLE families (
  id                    TEXT PRIMARY KEY,
  family_code           TEXT NOT NULL UNIQUE CHECK (length(family_code) = 5),
                        -- 5 digits: 2-digit village id + 3-digit family number, e.g. 47123. Never reused.
  village_id            INTEGER NOT NULL REFERENCES villages(id),
  zone_id               INTEGER REFERENCES zones(id),
  head_member_id        TEXT,
  address_line          TEXT NOT NULL DEFAULT '',
  post_office           TEXT NOT NULL DEFAULT '',
  taluka                TEXT NOT NULL DEFAULT '',
  district              TEXT NOT NULL DEFAULT '',
  pincode               TEXT NOT NULL DEFAULT '',
  landline              TEXT NOT NULL DEFAULT '',
  status                TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','merged','archived')),
  merged_into_family_id TEXT REFERENCES families(id),
  live_version          INTEGER NOT NULL DEFAULT 1,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX families_village ON families(village_id, zone_id) WHERE status = 'active';

CREATE TABLE family_contacts (
  id          TEXT PRIMARY KEY,
  family_id   TEXT NOT NULL REFERENCES families(id),
  kind        TEXT NOT NULL CHECK (kind IN ('mobile','email')),
  value       TEXT NOT NULL,                 -- +91XXXXXXXXXX or lower-case email
  member_id   TEXT,
  is_primary  INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  can_verify  INTEGER NOT NULL DEFAULT 1,
  UNIQUE (family_id, kind, value)
);
CREATE INDEX family_contacts_value ON family_contacts(value);

CREATE TABLE members (
  id                      TEXT PRIMARY KEY,
  family_id               TEXT NOT NULL REFERENCES families(id),
  member_code             TEXT NOT NULL UNIQUE CHECK (length(member_code) = 7),
                          -- 7 digits: family_code (5) + 2-digit member number, e.g. 4712301. Never reused.
  serial_no               INTEGER NOT NULL,
  full_name_gu            TEXT NOT NULL CHECK (length(full_name_gu) BETWEEN 2 AND 120),
  full_name_en            TEXT NOT NULL DEFAULT '',
  search_name             TEXT NOT NULL DEFAULT '',  -- lower-case gu + en names for search
  relation_to_head        TEXT NOT NULL,
  gender                  TEXT CHECK (gender IN ('male','female','other')),
  birth_date              TEXT,
  birth_year              INTEGER CHECK (birth_year BETWEEN 1900 AND 2100),
  birth_date_is_estimated INTEGER NOT NULL DEFAULT 0,
  marital_status          TEXT CHECK (marital_status IN ('unmarried','married','widowed','divorced','separated')),
  vatan_village_id        INTEGER REFERENCES villages(id),
  vatan_text              TEXT NOT NULL DEFAULT '',
  mosal_village_id        INTEGER REFERENCES villages(id),
  mosal_text              TEXT NOT NULL DEFAULT '',
  education_level         TEXT,
  education_detail        TEXT NOT NULL DEFAULT '',
  blood_group             TEXT CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-','unknown')),
  occupation_category     TEXT,
  occupation_detail       TEXT NOT NULL DEFAULT '',
  work_location           TEXT NOT NULL DEFAULT '',
  current_village_id      INTEGER REFERENCES villages(id),
  current_city_text       TEXT NOT NULL DEFAULT '',
  mobile                  TEXT NOT NULL DEFAULT '',  -- member's own number, shown only if show_phone
  status                  TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','deceased','moved_out','removed')),
  moved_to_family_id      TEXT REFERENCES families(id),
  show_in_matrimony       INTEGER NOT NULL DEFAULT 0,
  blood_donor_opt_in      INTEGER NOT NULL DEFAULT 0,
  show_phone              INTEGER NOT NULL DEFAULT 0,
  hidden_from_public      INTEGER NOT NULL DEFAULT 0,
  photo_path              TEXT,
  created_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (family_id, serial_no)
);
CREATE UNIQUE INDEX members_one_head_per_family ON members(family_id) WHERE relation_to_head = 'self' AND status = 'active';
CREATE INDEX members_family ON members(family_id) WHERE status = 'active';
CREATE INDEX members_matrimony ON members(gender, education_level, marital_status) WHERE show_in_matrimony = 1 AND status = 'active';
CREATE INDEX members_blood ON members(blood_group) WHERE blood_donor_opt_in = 1 AND status = 'active';

CREATE TABLE family_forms (
  id                   TEXT PRIMARY KEY,
  family_id            TEXT NOT NULL REFERENCES families(id),
  collected_by_name    TEXT NOT NULL DEFAULT '',
  collected_by_user_id TEXT,
  collected_on         TEXT,
  signed_paper_on_file INTEGER NOT NULL DEFAULT 0,
  scan_path            TEXT,
  change_request_id    TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ---------- Staff (logins) ----------
CREATE TABLE staff (
  id                   TEXT PRIMARY KEY,
  email                TEXT NOT NULL UNIQUE,
  display_name         TEXT NOT NULL,
  role                 TEXT NOT NULL CHECK (role IN ('admin','executive')),
  phone                TEXT NOT NULL DEFAULT '',
  password_hash        TEXT NOT NULL,               -- pbkdf2$iterations$salt$hash
  totp_secret          TEXT,                         -- base32, set when the second factor is turned on
  active               INTEGER NOT NULL DEFAULT 1,
  village_scope        TEXT NOT NULL DEFAULT '[]',   -- JSON array of village ids; empty = all
  can_publish_directly INTEGER NOT NULL DEFAULT 0,
  can_manage_admins    INTEGER NOT NULL DEFAULT 0,
  failed_logins        INTEGER NOT NULL DEFAULT 0,
  locked_until         TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,        -- sha-256 of the cookie token
  staff_id   TEXT NOT NULL REFERENCES staff(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL,
  mfa_ok     INTEGER NOT NULL DEFAULT 0
);

-- ---------- Change requests (the approval workflow) ----------
CREATE TABLE verifications (
  id                  TEXT PRIMARY KEY,
  channel             TEXT NOT NULL,          -- dev, whatsapp_reverse, sms, representative, staff
  destination_hash    TEXT NOT NULL DEFAULT '',
  destination_masked  TEXT NOT NULL DEFAULT '',
  family_id           TEXT,
  contact_id          TEXT,
  purpose             TEXT NOT NULL DEFAULT 'change_request',
  code_hash           TEXT,
  attempts            INTEGER NOT NULL DEFAULT 0,
  expires_at          TEXT,
  verified_at         TEXT,
  used_at             TEXT,
  ip_hash             TEXT NOT NULL DEFAULT '',
  verified_by_staff_id TEXT,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX verifications_family ON verifications(family_id, created_at);

CREATE TABLE change_requests (
  id                   TEXT PRIMARY KEY,
  ref_no               TEXT NOT NULL UNIQUE,  -- e.g. R-26-04821
  kind                 TEXT NOT NULL CHECK (kind IN ('new_family','add_member','edit_member','remove_member','edit_family')),
  family_id            TEXT REFERENCES families(id),
  village_id           INTEGER REFERENCES villages(id),
  source               TEXT NOT NULL CHECK (source IN ('public','executive','admin')),
  requester_name       TEXT NOT NULL DEFAULT '',
  requester_relation   TEXT NOT NULL DEFAULT '',
  requester_member_id  TEXT,
  requester_phone      TEXT NOT NULL DEFAULT '',
  verification_id      TEXT REFERENCES verifications(id),
  verification_method  TEXT NOT NULL DEFAULT 'representative_call',
  needs_call           INTEGER NOT NULL DEFAULT 0,
  call_confirmed_by    TEXT REFERENCES staff(id),
  call_confirmed_at    TEXT,
  submitted_by_user_id TEXT REFERENCES staff(id),
  base_version         INTEGER NOT NULL DEFAULT 0,
  note                 TEXT NOT NULL DEFAULT '',
  status               TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('draft','pending','needs_info','approved','rejected','withdrawn','superseded')),
  locked_by            TEXT REFERENCES staff(id),
  locked_until         TEXT,
  reviewed_by          TEXT REFERENCES staff(id),
  reviewed_at          TEXT,
  review_note          TEXT NOT NULL DEFAULT '',
  consent_given        INTEGER NOT NULL DEFAULT 0,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX change_requests_status ON change_requests(status, created_at);
CREATE INDEX change_requests_family ON change_requests(family_id);

CREATE TABLE change_request_items (
  id                TEXT PRIMARY KEY,
  change_request_id TEXT NOT NULL REFERENCES change_requests(id),
  target            TEXT NOT NULL CHECK (target IN ('family','member')),
  member_id         TEXT,
  action            TEXT NOT NULL CHECK (action IN ('insert','update','remove')),
  payload           TEXT NOT NULL DEFAULT '{}',  -- JSON: new values
  previous          TEXT NOT NULL DEFAULT '{}',  -- JSON: values when the request was sent
  sort_order        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX change_request_items_req ON change_request_items(change_request_id);

-- Append-only history. Triggers below stop anyone, admins included, from changing it.
CREATE TABLE audit_log (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  actor_type        TEXT NOT NULL CHECK (actor_type IN ('admin','executive','system','public')),
  actor_id          TEXT,
  actor_name        TEXT NOT NULL DEFAULT '',
  action            TEXT NOT NULL,
  entity            TEXT NOT NULL,
  entity_id         TEXT,
  change_request_id TEXT,
  before            TEXT,
  after             TEXT
);
CREATE INDEX audit_log_entity ON audit_log(entity, entity_id);
CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

-- ---------- Content ----------
CREATE TABLE events (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  title_gu      TEXT NOT NULL,
  title_en      TEXT NOT NULL DEFAULT '',
  type          TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('meeting','festival','felicitation','health_camp','other')),
  starts_at     TEXT NOT NULL,   -- local India time, YYYY-MM-DDTHH:MM
  ends_at       TEXT,
  venue_gu      TEXT NOT NULL DEFAULT '',
  venue_en      TEXT NOT NULL DEFAULT '',
  village_id    INTEGER REFERENCES villages(id),
  map_url       TEXT NOT NULL DEFAULT '',
  summary_gu    TEXT NOT NULL DEFAULT '',
  summary_en    TEXT NOT NULL DEFAULT '',
  body_gu       TEXT NOT NULL DEFAULT '',
  body_en       TEXT NOT NULL DEFAULT '',
  minutes_gu    TEXT NOT NULL DEFAULT '',
  minutes_en    TEXT NOT NULL DEFAULT '',
  cover_photo   TEXT,
  published     INTEGER NOT NULL DEFAULT 1,
  show_on_home  INTEGER NOT NULL DEFAULT 1,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE event_photos (
  id         TEXT PRIMARY KEY,
  event_id   TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  path       TEXT NOT NULL,
  caption_gu TEXT NOT NULL DEFAULT '',
  caption_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE programs (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  title_gu        TEXT NOT NULL,
  title_en        TEXT NOT NULL DEFAULT '',
  category        TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('education','medical','felicitation','financial_aid','other')),
  summary_gu      TEXT NOT NULL DEFAULT '',
  summary_en      TEXT NOT NULL DEFAULT '',
  eligibility_gu  TEXT NOT NULL DEFAULT '',
  eligibility_en  TEXT NOT NULL DEFAULT '',
  benefits_gu     TEXT NOT NULL DEFAULT '',
  benefits_en     TEXT NOT NULL DEFAULT '',
  how_to_apply_gu TEXT NOT NULL DEFAULT '',
  how_to_apply_en TEXT NOT NULL DEFAULT '',
  documents_gu    TEXT NOT NULL DEFAULT '',
  documents_en    TEXT NOT NULL DEFAULT '',
  deadline        TEXT,
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','always_open')),
  show_on_home    INTEGER NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  published       INTEGER NOT NULL DEFAULT 1,
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE program_contacts (
  id         TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  name_gu    TEXT NOT NULL,
  name_en    TEXT NOT NULL DEFAULT '',
  role_gu    TEXT NOT NULL DEFAULT '',
  role_en    TEXT NOT NULL DEFAULT '',
  phone      TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE carousel_slides (
  id         TEXT PRIMARY KEY,
  image_path TEXT NOT NULL,
  caption_gu TEXT NOT NULL DEFAULT '',
  caption_en TEXT NOT NULL DEFAULT '',
  link_url   TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE site_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- ---------- Abuse limits ----------
CREATE TABLE rate_limits (
  bucket       TEXT NOT NULL,   -- e.g. "search:<iphash>", "otp:<family>"
  window_start TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);

CREATE TABLE contact_reveals (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  kind      TEXT NOT NULL,      -- matrimony, blood
  member_id TEXT NOT NULL,
  ip_hash   TEXT NOT NULL DEFAULT ''
);
