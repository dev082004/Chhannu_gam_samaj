# 06 · Change requests, approval and audit trail

Every change to families and members follows one path: **request → (verification) → admin review → apply → audit**. This keeps the live member list trustworthy and shows which admin approved each change.

## 1. Request types

| Kind | Who can send | Items | Notes |
| --- | --- | --- | --- |
| `new_family` | Public (verified phone + representative call), executive, admin | 1 family + N members | A paper form becomes one request |
| `add_member` | Verified requester, executive, admin | 1 member | e.g. newborn, new daughter-in-law |
| `edit_member` | Verified requester, executive, admin | 1 member (changed fields) | e.g. education finished, marriage |
| `remove_member` | Verified requester, executive, admin | 1 member | Reason required; record kept with a status |
| `edit_family` | Verified requester, executive, admin | family fields | Changing registered mobile numbers needs a call-back |
| `move_member` | Executive, admin (or two linked public requests) | 1 member, 2 families | Marriage within the samaj |

## 2. States

```mermaid
stateDiagram-v2
  [*] --> draft: executive saves
  draft --> pending: submit
  [*] --> pending: public submit (verified)
  pending --> awaiting_call: new family / fallback verification
  awaiting_call --> pending: representative confirms
  awaiting_call --> rejected: cannot confirm
  pending --> in_review: admin opens (soft lock 15 min)
  in_review --> approved: admin approves
  in_review --> rejected: admin rejects (reason)
  in_review --> needs_info: admin asks a question
  needs_info --> pending: requester / executive answers
  pending --> withdrawn: requester withdraws
  pending --> superseded: newer request for same member merged
  approved --> [*]
  rejected --> [*]
```

## 3. What happens on approval

`approve_change_request(request_id)` runs as one database transaction:

1. Checks the caller is an active admin and, if the rule is on, not the person who submitted it.
2. Locks the request and the family row.
3. Compares `request.base_version` with `families.live_version`. If they differ, stops and tells the admin to review again (someone changed the family meanwhile).
4. Applies each item: insert, update, or status change for removals (never a hard delete).
5. For `new_family`: creates the family with a new `family_code`, inserts members, sets the head, copies the verified mobile into `family_contacts` with `can_verify = true`.
6. Increments `families.live_version`; sets `updated_at`.
7. Writes one `audit_log` row per item with `before` and `after`.
8. Sets `status = approved`, `reviewed_by`, `reviewed_at`.
9. Optionally queues an SMS/WhatsApp notice to the requester (could-have).

Rejection stores the reason, which the requester sees when checking status.

## 4. Multiple admins

- **Who approved** is stored on every request (`reviewed_by`) and every audit row (`actor_id`). Admins see "Approved by ADMIN NAME, 18 Dec 2026, 4:12 PM" on the request and in the family's history. The public family card shows only "Last updated on 18 Dec 2026"; whether to also show the admin's name publicly is a decision for Dev ([13](13-open-decisions.md)).
- **Soft lock:** when an admin opens a request, others see "Being reviewed by NAME" for 15 minutes, to avoid two people working on it.
- **Optional two-person rule** for `remove_member`, `edit_family` with a number change, and family merges: the first admin marks "approve (1/2)", a different admin completes it.
- **Self-approval:** blocked when another active admin exists.

## 5. Audit trail

- `audit_log` is append-only. Nobody, including admins, can edit or delete rows (no grants; enforced in the database).
- It records: approvals and rejections, content edits (events, programs, representatives), staff changes, logins of staff, exports.
- Admins can view a family's full history: every version, who asked, how they were verified, who approved.
- **Revert:** an admin can create a new request that restores an earlier version; it goes through approval like any other change, so the history stays linear.

## 6. Notifications to staff

- Daily summary to admins (email or WhatsApp message link) when requests are waiting: "12 requests waiting, oldest 3 days".
- Representative call-back requests appear in a separate list filtered by village, so representatives (as executives) can see the calls they need to make.

## 7. Service levels (targets, not system rules)

- Public requests reviewed within 7 days.
- Blood donor opt-in/opt-out changes reviewed within 2 days, since stale donor data matters in emergencies.
- Requests older than 30 days in `needs_info` are closed automatically with a message.
