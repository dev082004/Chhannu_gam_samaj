# Channu Gam Samaj · છન્નુ ગામ સમાજ

Website for Channu Gam Samaj: programs and events, the member directory, blood donor search, and a way for families to ask for changes to their details, which staff approve before anything goes public. Gujarati first, with an English switch; built for phones first.

## Stack

- **Next.js 16** (App Router, server-rendered pages and server actions), React 19, plain CSS
- **Cloudflare Workers** through [OpenNext](https://opennext.js.org/cloudflare) (`@opennextjs/cloudflare`)
- **Cloudflare D1** (SQLite) for data, **R2** for photos, **Turnstile** for bot checks
- No client-side database access and no third-party scripts besides Turnstile

## What is in it

| Area | Pages |
| --- | --- |
| Public | Home with photo carousel, about, programs, events, villages with their representatives (96 villages, 48 active), member directory by village and family, family page, matrimony search (opt-in only), blood donor search, privacy page, language switch |
| Families | `/request`: new family, add a member, edit a member or family, remove a member; status lookup by request number. Identity check is pluggable; today a representative calls back (WhatsApp and SMS codes are not built) |
| Staff (`/staff`) | Sign-in with password and authenticator app, request queue with side-by-side review, approve or reject, paper-form entry, content editor (events, programs, slides, representatives, villages, zones, site text), staff management, history and CSV export |

Member IDs follow the samaj's scheme: a 5-digit family code (2-digit village + 3-digit family) and a 7-digit member code (family code + 2-digit member number), never reused. See [docs/03](docs/03-data-model.md#3a-member-and-family-ids-as-built).

## Run it locally

Needs Node 22 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars        # then put a long random string in SESSION_SECRET
npm run db:migrate:local              # creates the local D1 database
npm run db:seed:local                 # about 110 clearly fake members across the villages
npm run staff:create -- --email you@example.com --name "Your Name"            # first admin
npm run dev                           # http://localhost:3000
```

`staff:create` prints a temporary password once. Sign in at `/staff/login`; you will be asked to set a new password and add an authenticator app. Add `--role executive` for a village volunteer.

`VERIFY_PROVIDER=dev` in `.dev.vars` shows the verification code on screen so you can test the request flow without a phone. It works only under `npm run dev`.

Other commands:

```bash
npm test             # unit tests (passwords, tokens, authenticator codes, input checks)
npm run lint         # TypeScript check
npm run preview      # build for Cloudflare and run it locally in the Workers runtime
```

## Database migrations

Migrations live in [`db/migrations/`](db/migrations/) and run in order. To change the schema, add a new numbered file (never edit one that has run on the live database), then:

```bash
npm run db:migrate:local     # your machine
npm run db:migrate:remote    # the live database, before deploying code that needs it
```

## Deploy to Cloudflare

One-time setup:

```bash
npx wrangler login
npx wrangler d1 create cgs-db           # paste the database_id it prints into wrangler.jsonc
npx wrangler r2 bucket create cgs-media
npx wrangler secret put SESSION_SECRET  # at least 32 random characters, e.g. openssl rand -base64 48
npx wrangler secret put TURNSTILE_SECRET_KEY
```

Create a Turnstile widget for your domain in the Cloudflare dashboard and put its site key in `TURNSTILE_SITE_KEY` in `wrangler.jsonc`. Then:

```bash
npm run db:migrate:remote
npm run staff:create -- --email you@example.com --name "Your Name" --remote
npm run deploy
```

**Updating the live site** after a new push: `git pull`, `npm install`, `npm run db:migrate:remote`, `npm run deploy`. Data changes always come as migrations, so the seed is never run again.

**Admin sign-in:** there is no default admin password. Your admin login is the email you gave `staff:create`, with the temporary password it printed once. To add another admin or a volunteer:

```bash
npm run staff:create -- --email someone@example.com --name "Their Name" --remote                    # admin
npm run staff:create -- --email someone@example.com --name "Their Name" --role executive --remote   # village volunteer
```

Lost the password, or locked out? Give the account a new temporary password (it also unlocks it and signs it out everywhere). Add `--reset-2fa` if the phone with the authenticator app is lost too; the app is then set up again at the next sign-in:

```bash
npm run staff:create -- --email you@example.com --reset --remote
npm run staff:create -- --email you@example.com --reset --reset-2fa --remote
```

This needs `wrangler login` to the Cloudflare account, so it works even when no admin can sign in. Every reset is written to the History page. Admins can also add staff from the Staff page once signed in.

**Managing content:** signed-in admins edit everything shown on the public site from **Content**: events (with their photo gallery), programs (with their contact people), home page photos, village representatives, villages (turn a village on or off), zones and the site text such as the About paragraph. A new event or program opens on its own page, where photos or contacts are added. Removing a photo, or an event with photos, also deletes the uploaded files.

**Preview with fake data:** `npm run db:seed:remote` loads the same clearly fake families into the Cloudflare database, so you can show the site before real data exists. Run it only on a fresh database after `db:migrate:remote`. Before real families are entered, clear the database (or delete and recreate `cgs-db` and apply the migrations again), so no fake records stay mixed in with real ones.

Never load the seed into a database that holds real families. Before sharing the link, do the Cloudflare security steps in [docs/14-security.md](docs/14-security.md#5-what-dev-must-set-up-in-cloudflare-before-going-live): Cloudflare Access in front of `/staff`, a WAF rate-limit rule, and Bot Fight Mode.

## Security

See [docs/14-security.md](docs/14-security.md): what the public can and cannot see, how staff accounts are protected, the settings to make in Cloudflare, and the known gaps. Never commit `.dev.vars` or any secret.

## Documentation

The user specification and SDLC documents are in [`docs/`](docs/README.md):

- [User specification](docs/00-user-spec.md): who uses the site and what each page does
- [Requirements (SRS)](docs/01-srs.md), [UX](docs/02-ux-and-information-architecture.md), [Data model](docs/03-data-model.md), [Roles](docs/04-roles-and-permissions.md)
- [Identity check without login](docs/05-identity-verification.md), [Approvals and audit](docs/06-change-request-workflow.md), [Search](docs/07-search-design.md), [Privacy](docs/08-privacy-and-consent.md)
- [Architecture](docs/09-architecture-and-tech-stack.md), [Test plan](docs/10-test-plan.md), [Deployment](docs/11-deployment-and-maintenance.md), [Project plan](docs/12-project-plan.md)
- [Open decisions](docs/13-open-decisions.md)
