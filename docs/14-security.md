# 14 · Security: what is built and what to set up in Cloudflare

Dev asked (Dec 18) for a site that resists automated and AI-driven attacks and does not leak member data. This page lists what the code does, what the owner must configure in Cloudflare, and what is still open. It describes the code on `dev/develop`.

No website can promise it will "withstand any attack". The aim is that a scraper or bot gets only what any visitor already sees, a little at a time, and that changing data always needs a person who is checked.

## 1. What the public can see

- Public pages read only two database views, `public_families` and `public_members` (`db/migrations/0002_public_views.sql`). They never contain phone numbers, emails, addresses or birth dates. Age is shown, never the birth date.
- Children under 18 show only name, relation and gender; age, education, blood group and the rest are blanked in the view itself, and they can never appear in matrimony or blood search.
- A member's phone number is never in the page HTML. For blood donors and matrimony profiles who opted in, the contact number is fetched one at a time from `/api/reveal` when someone taps "Show number". Each reveal is limited per visitor per hour and per day, and per member per day, and is logged with a hashed IP.
- The numbers of village representatives and the samaj office are shown openly, because they are public contacts. If the representatives prefer, their numbers can be moved behind the same tap.
- Every list is capped at 200 rows per page, and directory pages are limited to 400 views per visitor per day, so bulk copying is slow and noticeable.
- Visitor IPs and phone numbers are stored only as keyed hashes (HMAC with `SESSION_SECRET`), not in plain text.
- Private paths (`/staff`, `/request`, `/api`) send `noindex` and `no-store`, so search engines and shared caches keep no copy.

## 2. Changing data

- Families never edit the live data. They send a request; an admin compares old and new side by side and approves or rejects it. Nothing goes public before approval.
- Before a request, the family proves it owns a saved phone number. Today the only real method is a representative's phone call (`VERIFY_PROVIDER=representative`). WhatsApp and SMS codes are **not built** (Dev's decision, Dec 18); only an empty slot is left in `src/lib/verify.ts`.
- Requests are limited per visitor (20 starts and 10 submissions an hour) and need the Turnstile bot check when it is configured.
- All database access is through parameterised queries (`src/lib/db.ts`); no SQL is built from user text. The content editor can write only the tables and columns listed in `src/lib/content-config.ts`.
- Every input is checked on the server (`src/lib/validate.ts`): lengths, allowed values, dates, Indian mobile numbers, https-only links, site-only paths for slide links.
- Uploaded images are checked by their first bytes (JPEG, PNG or WebP only, 3 MB at most), renamed to a random key and served with `nosniff`, so an HTML or script file cannot be uploaded as a picture.

## 3. Staff accounts

- No sign-up page. The first admin is made with `npm run staff:create`; admins add the rest from **Staff** in the panel. New accounts get a random temporary password shown once and must change it at first sign-in.
- Passwords: at least 12 characters, may not contain the email name, hashed with PBKDF2-SHA256 and a random salt.
- Admins must turn on an authenticator app (TOTP) before they can do anything. A code can be used only once.
- Sign-in limits: 10 tries per visitor per 15 minutes, 30 per account per day, and the account locks for 15 minutes after 5 wrong passwords. Unknown emails get the same message and the same delay as wrong passwords.
- Session cookies are `HttpOnly`, `Secure`, `SameSite=Strict`, signed, and stored server-side so they can be ended. Changing a password or deactivating someone ends their other sessions.
- Every form action checks the request's Origin header, which blocks cross-site form posts.
- Roles are checked on the server for every page and action. Executives see only their villages and cannot approve, edit content, manage staff or export.
- An admin cannot change their own role or deactivate themselves, and only an admin with `can_manage_admins` can change another admin.
- Every sign-in, approval, rejection, content edit and export is written to `audit_log`. Database triggers stop anyone from editing or deleting audit rows.
- The CSV export is admin-only, logged, and guards against spreadsheet formula injection.

## 4. Headers

Set for every page in `next.config.ts`: a Content Security Policy (scripts only from the site and Cloudflare Turnstile, no framing), HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` turning off camera, microphone and location, and `X-Frame-Options: DENY`.

## 5. What Dev must set up in Cloudflare (before going live)

1. **Signing secret:** `npx wrangler secret put SESSION_SECRET` with at least 32 random characters (for example the output of `openssl rand -base64 48`). The site refuses to run in production without a strong one.
2. **Turnstile:** create a Turnstile widget for the site's domain. Put the site key in `TURNSTILE_SITE_KEY` in `wrangler.jsonc` and run `npx wrangler secret put TURNSTILE_SECRET_KEY`. Without them the live site refuses the request and staff sign-in forms (it fails closed).
3. **Cloudflare Access in front of `/staff`:** Zero Trust → Access → add a self-hosted application for `your-domain/staff*`, allowing only the staff emails (one-time PIN by email is free). Then a stolen password alone is not enough, and bots never reach the sign-in page.
4. **WAF rate limiting rule:** for example 60 requests a minute per IP on `/members*`, `/blood*` and `/api/*`, action "Managed challenge". This stops scrapers before they reach the app.
5. **Bot Fight Mode** (Security → Bots): turn it on. Also turn on "Block AI bots" if the dashboard offers it.
6. **Never** load `db/seed/seed.sql` into the production database; it is fake data for testing.
7. Keep `VERIFY_PROVIDER` as `representative` until a real provider is built. Never set `VERIFY_PROVIDER=dev`, `ALLOW_DEV_VERIFY` or `ALLOW_NO_TURNSTILE` on the live site.
8. Give at least two trusted office bearers access to the Cloudflare account, each with two-factor sign-in.
9. Turn on D1 Time Travel (on by default) and export the database monthly (`npx wrangler d1 export cgs-db --remote --output backup.sql`), stored somewhere private.

## 6. Known gaps (not yet done)

- A lost admin password or authenticator is reset from the command line only (`npm run staff:create -- --email … --reset [--reset-2fa] --remote`), which needs access to the Cloudflare account. This is deliberate: there is no "forgot password" email link to abuse.

- The Content Security Policy allows inline scripts and styles (`'unsafe-inline'`) because Next.js needs them without a per-request nonce. Moving to a nonce needs middleware, which is still experimental on Cloudflare. Low risk today because no user text is rendered as HTML.
- Someone who knows an admin's email can lock that account for 15 minutes by typing wrong passwords. Cloudflare Access (step 3) removes this.
- If an image upload succeeds but another field in the same form is invalid, the image stays in R2 unused. Harmless, but takes space. (Photos removed in the editor, and photos of a deleted event, are deleted from R2.)
- The temporary password for a new staff member can be shown again for 2 minutes by reloading the Staff page.
- An executive with no villages chosen covers all villages. Choose villages for each executive.
- Not built yet: member export for admins (ADM-11), merging or moving a member between families (ADM-12), two-admin approval for removals.
- No automated penetration test has been run. The checks done are listed in the commit history and the test files (`tests/`), plus manual probes of SQL and script injection, cross-site posts, upload tricks and role limits.
