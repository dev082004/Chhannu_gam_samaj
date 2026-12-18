# 09 · Architecture and tech stack

> **As built (Dec 2026):** the site is Next.js 16 (App Router, server-rendered) on Cloudflare Workers through OpenNext, with Cloudflare D1 (SQLite) for data, R2 for photos and Turnstile for bot checks. There is no Supabase and no separate API: pages and server actions query D1 directly with parameterised SQL. See the [README](../README.md) for setup and [14 · Security](14-security.md) for the security design. Moving the CSP to per-request nonces is a later step.

Goal: a fast, cheap, low-maintenance site that one developer can run, building on the first draft (plain HTML/JS + Supabase).

## 1. Overview

```mermaid
flowchart TB
  subgraph Client["Browser (phone / desktop)"]
    UI["Static front end<br/>HTML · CSS · JS<br/>gu/en dictionaries<br/>service worker"]
  end
  subgraph CDN["Static hosting (GitHub Pages or Cloudflare Pages)"]
    Static["Pages, images, villages.json"]
  end
  subgraph Supabase
    Auth["Auth (staff only)"]
    RPC["Postgres functions<br/>public_* search · approve/reject"]
    DB[("PostgreSQL<br/>RLS on every table")]
    EF["Edge Functions<br/>otp-request · otp-verify<br/>submit-change-request · request-status<br/>staff-admin"]
    ST["Storage<br/>public: photos · private: form scans"]
  end
  SMS["SMS / OTP provider<br/>(DLT-registered)"]
  TS["Cloudflare Turnstile<br/>(CAPTCHA)"]

  UI -->|GET| Static
  UI -->|public search RPC| RPC
  UI -->|staff login| Auth
  UI -->|requests, OTP| EF
  EF --> SMS
  EF --> DB
  EF --> TS
  RPC --> DB
  UI -->|images| ST
```

## 2. Choices

| Layer | Choice | Why | Alternatives |
| --- | --- | --- | --- |
| Front end | **Vite + vanilla TypeScript with small components**, or keep plain ES modules as in the first draft | No heavy framework, small bundles for slow phones; Vite adds bundling, minification and multi-page builds | Astro (static-first, also good); React/Next.js (heavier than needed) |
| Styling | Plain CSS with custom properties, mobile-first media queries | Simple, fast | Tailwind |
| i18n | JSON dictionaries `gu.json`/`en.json`, `data-i18n` attributes, `?lang=` + localStorage | Already working in the first draft; extend to every page including staff pages | i18next |
| Fonts | Noto Sans Gujarati / Hind Vadodara, self-hosted, subset | Reliable Gujarati rendering | System fonts only |
| Hosting | **Cloudflare Pages** (free) or GitHub Pages | Free, global CDN, custom domain, HTTPS; Cloudflare adds Turnstile and better caching control | Netlify, Vercel |
| Database | **Supabase Postgres** (free tier, Mumbai region) | Already used; RLS; SQL functions; good free tier | Firebase (less suited to relational family data) |
| Server logic | **Supabase Edge Functions** (Deno/TypeScript) | OTP, token signing, submitting requests, staff management with service key kept server-side | Cloudflare Workers |
| Auth | Supabase Auth for staff (email + password, TOTP second factor; or phone OTP) | Built in | |
| OTP for public | Edge Function + Indian SMS OTP provider | See [05](05-identity-verification.md) | Supabase phone auth with SMS hook |
| CAPTCHA | Cloudflare Turnstile | Free, mostly invisible, works on low-end phones | hCaptcha |
| Images | Supabase Storage + client-side resize before upload; WebP | Small files | Cloudinary |
| Content editing | Admin panel in the same site writing to `events`, `programs`, etc. | Non-technical admins edit without Git | Keep JSON files in Git (first draft way) for v1 if admin panel slips |

**Recommendation:** move from the first draft's JSON content files to database tables for events, programs, villages and representatives, so admins can edit them without Git. Keep the first draft's i18n approach and page structure.

## 3. Front-end structure

```
/
├─ index.html                 home
├─ events/index.html, events/event.html
├─ programs/index.html
├─ villages/index.html
├─ members/index.html, members/family.html, members/matrimony.html
├─ blood/index.html
├─ request/index.html, request/status.html
├─ staff/login.html, staff/queue.html, staff/request.html,
│  staff/entry.html, staff/content.html, staff/people.html, staff/audit.html
├─ privacy.html, about.html, 404.html
├─ src/
│  ├─ i18n/{gu,en}.json, i18n.ts
│  ├─ api/{public,staff,otp}.ts      thin wrappers around supabase-js / fetch
│  ├─ components/{header,carousel,eventCard,programCard,villagePicker,familyCard,memberForm,…}.ts
│  ├─ pages/*.ts                     one entry per page
│  └─ styles/{base,components,pages}.css
├─ public/images/…, public/map/villages-active.webp
supabase/
├─ migrations/*.sql
├─ functions/{otp-request,otp-verify,submit-change-request,request-status,staff-admin}/index.ts
└─ seed/{talukas,villages,zones}.sql
docs/                          this documentation
```

Single-page app routing is avoided: each page is its own HTML file, which loads fast, works with GitHub Pages and degrades well.

## 4. Key API surface

| Name | Type | Caller | Purpose |
| --- | --- | --- | --- |
| `public_families(village, zone, q, page)` | SQL function | anon | Directory list |
| `public_family_detail(code)` | SQL function | anon | Family card |
| `public_matrimony_search(filters jsonb, page)` | SQL function | anon | Matrimony search |
| `public_blood_search(group, village, compatible, page)` | SQL function | anon | Blood search |
| `public_reveal_contact(kind, id)` | Edge Function | anon | Reveal a number on tap, rate-limited, logged |
| `otp-request` / `otp-verify` | Edge Functions | anon | Identity check |
| `submit-change-request` | Edge Function | anon with token, staff | Create request + items |
| `request-status` | Edge Function | anon with ref + OTP token | Status of a request |
| `approve_change_request(id)` / `reject_change_request(id, reason)` | SQL functions | admin | Apply / reject |
| `staff-admin` | Edge Function | admin | Create/deactivate staff accounts |

## 5. Performance budget

- HTML+CSS+JS for the home page ≤ 150 KB compressed; fonts ≤ 80 KB (subset); first carousel image ≤ 150 KB.
- Lighthouse mobile performance ≥ 85 on a mid-range phone profile.
- Village list, zones and representatives fetched once and cached (they change rarely).
- Images: `srcset` with 480/960/1600 px widths, `loading="lazy"` except the first slide.

## 6. Security

- Only the Supabase **anon** key in the browser; the **service role** key only in Edge Function secrets.
- RLS on all tables; public functions are `security definer` with fixed `search_path` and explicit column lists.
- CORS on Edge Functions limited to the site's domain.
- Content Security Policy headers (Cloudflare Pages `_headers` file).
- Dependency updates monthly; Supabase and provider secrets rotated yearly or when a staff member with access leaves.

## 7. Environments

| Env | Front end | Database | Purpose |
| --- | --- | --- | --- |
| Local | `npm run dev` | Supabase CLI local stack (Docker) | Development |
| Preview | Cloudflare Pages preview per branch | Supabase "staging" project (free) with fake data | Review before merge |
| Production | Cloudflare Pages from `main` | Supabase production project | Live site |

Branching: work happens on feature branches off `dev/draft` (or `develop`), merged to `main` for release. See [11](11-deployment-and-maintenance.md).
