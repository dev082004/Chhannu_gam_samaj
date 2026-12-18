-- Marriage or a move between samaj families (Dev's decision, Dec 18): the person gets a new
-- record and a new 7-digit code in the new family. The old record stays, marked moved_out,
-- with moved_to_family_id pointing to the new family; the new record points back to it.
ALTER TABLE members ADD COLUMN previous_member_id TEXT REFERENCES members(id);
CREATE INDEX members_previous ON members(previous_member_id) WHERE previous_member_id IS NOT NULL;
