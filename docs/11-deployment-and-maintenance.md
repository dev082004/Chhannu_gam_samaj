# 11 · Deployment and maintenance

> **As built (Dec 2026):** deployment is to Cloudflare Workers with D1 and R2, not Supabase or Pages. The exact steps are in the [README](../README.md#deploy-to-cloudflare) and the Cloudflare security settings in [14 · Security](14-security.md#5-what-dev-must-set-up-in-cloudflare-before-going-live). Backups: `npx wrangler d1 export cgs-db --remote --output backup.sql` plus D1 Time Travel.

## 1. Branches

| Branch | Purpose |
| --- | --- |
| `dev/draft` | Current working branch: these documents, then the code as it is built |
| `feature/*` | One feature each, merged into `dev/draft` by pull request |
| `main` | Production; only merged from `dev/draft` after testing |

GitHub Pages / Cloudflare Pages deploys `main` to production and every pull request to a preview URL.

## 2. One-time setup

1. **Supabase:** create `samaj-staging` and `samaj-prod` projects (Mumbai region). Run migrations with the Supabase CLI (`supabase db push`). Load the villages seed (96 villages, 48 marked active), talukas and zones.
2. **Auth:** turn off public sign-ups; set password rules; turn on TOTP second factor; create the first admin.
3. **Edge Functions:** deploy (`supabase functions deploy`), set secrets: OTP provider key, token signing secret, Turnstile secret.
4. **SMS/OTP:** pick a provider; complete DLT registration (principal entity, sender ID, Gujarati + English OTP templates). Test delivery on Jio, Airtel, Vi and BSNL numbers.
5. **Hosting:** connect the repo to Cloudflare Pages (or enable GitHub Pages on `main`), set build command `npm run build`, output `dist/`, environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. **Domain:** optional custom domain (e.g. a `.org` or `.in` for the samaj), HTTPS automatic.
7. **Turnstile:** create a site key for the domain.
8. **Content:** upload logo, map image, carousel photos, villages, representatives, first events and programs.
9. **Backups:** Supabase free tier keeps limited backups, so add a nightly GitHub Action that runs `pg_dump` (with a read-only role) and stores an encrypted dump as a private artifact or in private storage, kept 30 days.

## 3. Release process

1. Feature branch → pull request into `dev/draft`; CI runs unit, database and end-to-end tests, Lighthouse and axe.
2. Review on the preview URL with staging data.
3. Merge `dev/draft` → `main`; migrations applied to production first (`supabase db push --linked` to prod), then the front end deploys.
4. Smoke test on production: home loads in both languages, one search, staff login.
5. Note the release in `CHANGELOG.md`.

Migrations must be backward compatible for one release (add columns before using them, drop later), so a front-end rollback never breaks.

## 4. Data migration and launch

1. **Pilot:** 2–3 villages entered by executives from paper forms; office bearers check the result.
2. **Bulk entry:** executives enter the remaining paper forms village by village; admins approve in batches (an admin can approve all requests from one executive for one village after spot-checking).
3. **Soft launch:** share the link with representatives first, then in samaj WhatsApp groups.
4. **Public launch** at a samaj event, with a short demo in Gujarati and a printed QR code.

## 5. Running the site

| Task | Who | How often |
| --- | --- | --- |
| Review pending requests | Admins | Daily or every 2–3 days |
| Representative call-backs | Representatives / executives | As they come |
| Add events and photos | Admin | Per event |
| Update programs | Admin | When terms change |
| Check scraping / rate-limit alerts | Dev | Weekly |
| Check backups restore | Dev | Monthly (restore into staging) |
| Update dependencies | Dev | Monthly |
| Review staff list, remove inactive | Admins | Every 6 months |
| Re-confirm representative list | Admin | Yearly |
| Review privacy settings and consent wording | Office bearers | Yearly |

## 6. Monitoring

- Supabase dashboard: database size, API usage against free-tier limits, Edge Function errors.
- Uptime check (free service such as UptimeRobot) on the home page and one search function.
- SMS provider dashboard: delivery rate and balance; alert when balance is low.
- Weekly email digest to Dev: new requests, approvals, OTP volume, rate-limit hits.

## 7. Cost (expected)

| Item | Cost |
| --- | --- |
| Hosting (Cloudflare Pages / GitHub Pages) | Free |
| Supabase free tier | Free (watch for project pausing after inactivity on the free tier; a scheduled ping or upgrading to Pro avoids it) |
| SMS OTP | Small monthly amount, depends on volume and provider |
| DLT registration | One-time fee, depends on operator |
| Domain | Yearly fee if a custom domain is used |

## 8. Handover

Keep in the repository: this `docs/` folder, `README.md` with setup steps, `supabase/` migrations and seed, and an `ADMIN-GUIDE.md` in Gujarati for admins and executives (screenshots of the queue and the entry form). Keep secrets in the hosting and Supabase dashboards, never in Git. Give at least two trusted office bearers owner access to the Supabase project, the hosting account and the SMS account.
