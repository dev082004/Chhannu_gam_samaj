-- Redacted views for every public page (docs/08-privacy-and-consent.md section 3).
-- Public pages read ONLY from these views. They never contain phone numbers, addresses,
-- birth dates, or staff notes, and children under 18 show only name, relation and gender.

CREATE VIEW public_families AS
SELECT f.id, f.family_code, f.village_id, f.zone_id, f.head_member_id, f.updated_at
FROM families f
WHERE f.status = 'active';

CREATE VIEW public_members AS
WITH aged AS (
  SELECT m.*,
    CASE
      WHEN m.birth_date IS NOT NULL THEN
        CAST(strftime('%Y', 'now', '+330 minutes') AS INTEGER) - CAST(substr(m.birth_date, 1, 4) AS INTEGER)
        - (strftime('%m-%d', 'now', '+330 minutes') < substr(m.birth_date, 6, 5))
      WHEN m.birth_year IS NOT NULL THEN CAST(strftime('%Y', 'now', '+330 minutes') AS INTEGER) - m.birth_year
    END AS age
  FROM members m
  JOIN families f ON f.id = m.family_id AND f.status = 'active'
  WHERE m.status = 'active' AND m.hidden_from_public = 0
)
SELECT
  id, family_id, member_code, serial_no, full_name_gu, full_name_en, search_name, relation_to_head, gender,
  (age IS NOT NULL AND age < 18) AS is_minor,
  CASE WHEN age >= 18 THEN age END AS age,
  CASE WHEN age >= 18 THEN marital_status END AS marital_status,
  CASE WHEN age >= 18 THEN vatan_village_id END AS vatan_village_id,
  CASE WHEN age >= 18 THEN vatan_text ELSE '' END AS vatan_text,
  CASE WHEN age >= 18 THEN mosal_village_id END AS mosal_village_id,
  CASE WHEN age >= 18 THEN mosal_text ELSE '' END AS mosal_text,
  CASE WHEN age >= 18 THEN education_level END AS education_level,
  CASE WHEN age >= 18 THEN education_detail ELSE '' END AS education_detail,
  CASE WHEN age >= 18 THEN blood_group END AS blood_group,
  CASE WHEN age >= 18 THEN occupation_category END AS occupation_category,
  CASE WHEN age >= 18 THEN occupation_detail ELSE '' END AS occupation_detail,
  CASE WHEN age >= 18 THEN current_city_text ELSE '' END AS current_city_text,
  CASE WHEN age >= 18 THEN show_in_matrimony ELSE 0 END AS show_in_matrimony,
  CASE WHEN age BETWEEN 18 AND 65 THEN blood_donor_opt_in ELSE 0 END AS blood_donor_opt_in
FROM aged;
