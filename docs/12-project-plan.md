# 12 · Project plan (SDLC)

A plan for one developer working part-time, in two-week sprints. Dates are relative; adjust once Dev decides the start.

## 1. Phases

```mermaid
flowchart LR
  R[1. Requirements<br/>these docs, decisions] --> D[2. Design<br/>UI mockups, schema, DLT]
  D --> B[3. Build<br/>sprints 1–5]
  B --> T[4. Test<br/>automated + real users]
  T --> P[5. Pilot<br/>2–3 villages]
  P --> L[6. Launch]
  L --> M[7. Maintain<br/>and improve]
```

| Phase | Output | Exit criteria |
| --- | --- | --- |
| 1. Requirements | `docs/` (this set), answers to [13](13-open-decisions.md) | Office bearers agree on scope and privacy choices |
| 2. Design | Clickable mockups of home, directory, request flow, entry form (Figma or HTML prototype); final schema; DLT application started | Mockups tried with 3 villagers; schema reviewed |
| 3. Build | Code in `dev/draft`, sprint by sprint | Must requirements implemented |
| 4. Test | Test reports | [10 · Acceptance](10-test-plan.md#6-acceptance) met |
| 5. Pilot | 2–3 villages fully entered | Admins and executives comfortable; data checked |
| 6. Launch | Live site, announcement | — |
| 7. Maintain | Regular releases | [11 · Running the site](11-deployment-and-maintenance.md#5-running-the-site) |

## 2. Sprints (build phase)

| Sprint | Scope | Requirements |
| --- | --- | --- |
| 1 | Project setup (Vite, CI, Supabase staging), schema + migrations + seed of villages (96, 48 active), i18n framework, header/footer/language button, home skeleton | LANG-*, NFR-3/4 |
| 2 | Home: carousel, events preview, program cards, villages map + selector + representatives; Events, Programs, Villages pages; admin content editing (basic) | HOME-*, EVT-*, PRG-*, VIL-*, ADM-8 |
| 3 | Directory: public functions, village → family → members, family card, name search; executive login and paper-form entry with drafts and duplicate check | DIR-*, EXE-* |
| 4 | Change requests: request flow, OTP Edge Functions, tokens, status check; admin queue with side-by-side diff, approve/reject, audit log, multi-admin lock | REQ-*, ADM-1…7, ADM-10 |
| 5 | Matrimony and blood search, contact reveal, rate limits, Turnstile, privacy page and opt-ins; performance and accessibility pass | MAT-*, BLD-*, NFR-1/9 |
| 6 (buffer) | Bug fixes from usability tests, admin guide in Gujarati, backups, monitoring | NFR-10, handover |

## 3. Reusing the first draft

The first draft (in the project files, branch `website`, not yet in this repository) can supply:

- the i18n approach, header, carousel, program card styles and mobile table-to-card pattern;
- the Supabase approval idea (`submissions` + `approve_submission`), which becomes `change_requests` + `approve_change_request`;
- the blood page's group chips and compatible-donor logic.

It needs replacing for: the family-based schema, villages/zones/representatives, events vs programs split, OTP, executive role and audit trail.

## 4. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| DLT registration for SMS takes long | Request flow can't verify by SMS at launch | Start in phase 2; launch with representative call-back ([05 §8](05-identity-verification.md#8-if-there-is-no-sms-budget-at-launch)) |
| Paper forms incomplete or inconsistent | Bad data, duplicates | Pilot first; duplicate check; admins spot-check |
| Privacy concerns from families | Low trust, opt-outs | Clear consent, opt-ins off by default, privacy page, office bearers' sign-off |
| Admin workload too high in bulk entry | Slow approvals | Batch approval by executive + village; optional `can_publish_directly` for trusted executives |
| Free-tier limits or pausing | Site slow or down | Monitoring; Supabase Pro if usage grows |
| Single developer | Bus factor | Docs, admin guide, two owners on every account |
| Low adoption by elders | Site unused | Representatives help at events; WhatsApp-friendly links; usability fixes |

## 5. Definition of done (per feature)

- Works on a 360 px phone and on desktop, in Gujarati and English.
- Unit/database/e2e tests added and passing; axe shows no serious issues.
- No new public exposure of non-public fields (RLS test).
- Docs updated if behaviour changed.
