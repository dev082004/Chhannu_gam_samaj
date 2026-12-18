# 04 · Roles and permissions

Three roles. Only staff (executives and admins) have logins. The public never signs up.

## 1. Roles

| Role | How they get access | Who |
| --- | --- | --- |
| **Public** | Nothing; anyone with the link | Members, their relatives, anyone |
| **Verified requester** | A one-time code to a number on their family's record, valid for 30 minutes and only for that family ([05](05-identity-verification.md)) | A family member making a change |
| **Executive** | Account created by an admin; login with phone OTP or email + password | Data-entry volunteers, village representatives who collect forms |
| **Admin** | Account created by another admin; email + password + second factor | Trustees or office bearers who approve changes |

A "super admin" is not a separate role: any admin can add other admins, and that action is in the audit log. Dev may want to limit this to 1–2 people (see [13](13-open-decisions.md)).

## 2. Permission matrix

✓ = allowed · ✗ = not allowed · ◐ = limited (see note)

| Action | Public | Verified requester | Executive | Admin |
| --- | --- | --- | --- | --- |
| Read events, programs, villages, representatives | ✓ | ✓ | ✓ | ✓ |
| Search directory, open family cards (public fields) | ✓ | ✓ | ✓ | ✓ |
| Matrimony and blood search (public fields, opted-in members) | ✓ | ✓ | ✓ | ✓ |
| See phone, email, address, birth date of any family | ✗ | ◐ own family only | ◐ within village scope | ✓ |
| Send add / edit / remove request for a family | ✗ | ✓ for the verified family | ✓ any family in scope | ✓ |
| Submit a new family | ◐ phone verified, then representative check | ✓ | ✓ | ✓ |
| Check status of own request | ◐ with ref no. + OTP | ✓ | ✓ own submissions | ✓ all |
| Approve / reject requests | ✗ | ✗ | ✗ (◐ if `can_publish_directly`, see note) | ✓ |
| Edit live member data directly | ✗ | ✗ | ✗ | ✗ — admins change data through a request they approve, so the audit trail stays complete |
| Manage events, programs, carousel, site text | ✗ | ✗ | ✗ | ✓ |
| Manage villages, zones, representatives | ✗ | ✗ | ✗ | ✓ |
| Manage staff | ✗ | ✗ | ✗ | ✓ |
| View audit log | ✗ | ✗ | ◐ own actions | ✓ |
| Export member data | ✗ | ✗ | ✗ | ✓ (logged) |
| View paper-form scans | ✗ | ✗ | ◐ ones they uploaded | ✓ |

**Note on executives publishing directly:** Dev's message says executives "have access to data entry" and admins approve "every new, edit, remove request". This spec routes executive entries through admin approval too. If the samaj wants trusted executives to publish without waiting, an admin can turn on `can_publish_directly` for that person; their changes are then auto-approved and marked "entered by NAME, no review". Decision in [13](13-open-decisions.md).

**Admins approving their own changes:** by default an admin cannot approve a request they submitted themselves when there is more than one admin. With a single admin, self-approval is allowed and flagged.

## 3. How this is enforced (original Supabase plan; see [14 · Security](14-security.md) for what is built)

- **Row-level security (RLS)** on every table. The `anon` role has no direct `select` on `families`, `members`, `family_contacts`, `change_requests`, `audit_log`, `staff`.
- The public reads through `security definer` functions that return only public columns and only opted-in rows (`public_families`, `public_family_detail`, `public_matrimony_search`, `public_blood_search`), with page-size caps.
- The public writes only through `submit_change_request(...)`, which checks that the caller's session holds a verified phone that belongs to the target family ([05](05-identity-verification.md)).
- Staff role comes from the `staff` table, looked up by `auth.uid()` in helper functions `is_admin()`, `is_executive()`, `in_scope(village_id)`.
- `approve_change_request(id)` and `reject_change_request(id, reason)` are the only paths that write to `families` and `members`. They check `is_admin()`, lock the request, compare `base_version`, apply items in one transaction, write `audit_log`, and set `reviewed_by`.
- `audit_log` has no update/delete grants for anyone; inserts happen only inside the functions above.
- Staff sign-up is disabled in Supabase Auth; admins create staff accounts from the admin panel through an Edge Function that uses the service key on the server side only.

```mermaid
sequenceDiagram
  participant B as Browser (public)
  participant F as Public functions (RPC)
  participant T as Tables (RLS)
  B->>F: public_family_detail('47123')
  F->>T: select allowed columns (definer rights)
  T-->>F: rows
  F-->>B: public fields only
  B--xT: direct select on members (denied by RLS)
```

## 4. Account lifecycle

- **Create:** admin adds name, phone/email, role, village scope. The person gets an invite link or logs in with phone OTP.
- **Deactivate:** admin sets `active = false`; sessions end on next request. Records they made stay, with their name.
- **Leaving office:** deactivate rather than delete, so "approved by" names stay meaningful.
- **Lost phone / password:** another admin resets. If there is only one admin, Dev keeps the Supabase project owner login as the break-glass recovery path.
