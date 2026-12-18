-- Staff login hardening: forced password change after an admin sets a temporary one,
-- and one-time use of each authenticator code (stops a seen code being replayed).
ALTER TABLE staff ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE staff ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0;
ALTER TABLE staff ADD COLUMN last_login_at TEXT;
CREATE INDEX sessions_staff ON sessions(staff_id);
