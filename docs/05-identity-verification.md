# 05 · Confirming who is making a change, without a login

> **As built (Dec 2026):** verification is pluggable (`src/lib/verify.ts`, `VERIFY_PROVIDER`). Only `representative` (a representative calls the family back, free) and `dev` (local testing, shows the code on screen) work. WhatsApp and SMS codes are **not built**, by Dev's decision on Dec 18; their slots are empty stubs. Supabase Edge Functions below are replaced by Next.js server actions on Cloudflare.

Dev's question: *if I want to add my newborn son, the system should first confirm that Dev Patel is adding this data, without login or any other credentials. Same for edit and remove.*

This document compares the ways to do that and recommends one.

---

## 1. What the check has to achieve

1. **Tie the request to a real person and phone** so admins know whom to call and spam is rare.
2. **Show the person belongs to that family**, so a stranger cannot change someone else's family.
3. **Work for a villager with a basic phone**: no email, no password, no app to install, minimal typing.
4. **Cost close to nothing** and be simple to run.
5. **Never be the only safeguard.** Every change still waits for an admin, so the check needs to be good, not perfect.

## 2. Options compared

| # | Option | How it works | Proves family link? | Villager-friendly | Cost | Main risks |
| --- | --- | --- | --- | --- | --- | --- |
| A | **SMS code to a mobile already on the family record** | User picks their family; the site sends a 6-digit code to a number saved for that family (shown masked); user types it | **Yes**, the number came from the family's own form | High: SMS works on every phone; Android can auto-fill the code | Small per-SMS cost + one-time DLT registration | Number changed or typed wrong on the form; a family member with phone access acting against others (admin review catches) |
| B | SMS code to any number the user types | Proves the person holds that phone | No | High | Same as A | Anyone can request changes to any family; admins must call every time |
| C | Knowledge questions | Family code + head's birth year + last digits of the family mobile | Weak: relatives, neighbours and anyone who saw the paper form know these | Medium: people forget family codes | Free | Easy to guess; leaks data if answers are checked one by one |
| D | Email code | Code sent to the family's saved email | Yes, if email is on record | Low: few villagers use email | Free (Supabase/SMTP) | Most families won't have one |
| E | WhatsApp code | Code sent by WhatsApp Business to the family's number | Yes (same number as A) | Very high: almost everyone uses WhatsApp | Per-message cost; needs a verified Business account and approved template | Setup effort; Meta account rules |
| F | Missed-call check | User gives a missed call to a samaj number from the family's phone; caller ID confirms | Yes | Very high: no typing | Rental of a virtual number from a provider | Extra vendor; caller ID spoofing is rare but possible |
| G | **Representative call-back** | Request is held until the village representative or an admin phones the family and confirms | Yes, by a person who knows them | Very high | Free, but costs volunteers' time | Slow; doesn't scale if volume is high |
| H | No check, admin approval only | Same as the first draft site | No | Highest | Free | Spam and pranks land on admins; no accountability |

## 3. Recommendation

**Use A, an SMS one-time code to a mobile number already on the family's record, with G, a representative call-back, as the fallback. Offer D (email) where the family has an email, and add E (WhatsApp) later if SMS delivery proves unreliable.**

Why:

- The family's mobile number on the paper form is the one thing that is both **already collected** and **only in the family's hands**. Sending the code there proves the requester has access to the family's own phone, which is what Dev means by "confirm that Dev Patel is adding this data".
- It needs **nothing new** from villagers: they receive an SMS like any bank or gas-booking code.
- The **admin approval stays the real gate.** The code makes sure requests come from the family; the admin makes sure the content is right.
- The representative fallback covers the cases a code can't: no number on record, number changed, wrong number typed during data entry, or a brand-new family.

## 4. How it works

### 4.1 Edit or add to an existing family

```mermaid
sequenceDiagram
  actor U as Requester (e.g. Dev)
  participant W as Website
  participant OTP as OTP service (Edge Function + SMS provider)
  participant DB as Database
  actor A as Admin
  U->>W: Pick village, find family (head name or family code)
  U->>W: "I am Dev Patel (son)"
  W->>DB: Get verifiable numbers for this family (masked)
  W-->>U: Send code to ******21 ?
  U->>W: Send code (+ invisible CAPTCHA)
  W->>OTP: request(family_id, contact_id)
  OTP->>OTP: Check rate limits
  OTP-->>U: SMS: "છન્નુ ગામ સમાજ: તમારો કોડ 482913 છે. 10 મિનિટ માન્ય."
  U->>W: Enter 482913
  W->>OTP: verify(code)
  OTP->>DB: Record verification (hashed phone, family, time)
  OTP-->>W: Short-lived token (family_id, contact, expires in 30 min)
  U->>W: Fill in new member details, send
  W->>DB: submit_change_request(token, items)
  DB-->>W: Ref no. R-26-04821 (status pending)
  A->>DB: Review side by side, approve
  DB->>DB: Apply change, write audit log, set reviewed_by = A
```

Rules:

- The user never types the family's number. They see only the last 2 digits (`******21`) and choose which saved number to use, if there are several. Showing only 2 digits avoids leaking numbers to people browsing families.
- Code: 6 digits, valid 10 minutes, at most 5 wrong tries, then a 30-minute wait.
- After a correct code, the browser holds a **token for that one family for 30 minutes**. It is enough to send one or more requests and check their status, and it does not unlock other families.
- The verified number is stored on the request (masked for display, full for admins), so the admin can call back.
- The requester's own name is self-declared ("I am Dev Patel, son"). The code proves access to the family phone, not which person is holding it. That is acceptable because the admin sees both and can call.

### 4.2 New family (not on the list yet)

1. The user enters the family's details including a mobile number.
2. A code goes to **that** number. This proves they hold the phone, not that they belong to the samaj.
3. The request is marked **"Needs representative confirmation"**. The village representative (or an admin) calls, confirms the family belongs to the samaj, and ticks *confirmed by call* in the admin screen.
4. An admin approves. The mobile number becomes the family's verifiable number for future changes.

### 4.3 Fallbacks

| Situation | What the site offers |
| --- | --- |
| No mobile on record, or none of the numbers is in use any more | *પ્રતિનિધિ દ્વારા ખાતરી* (Confirm through representative): the user enters their current number, gets a code on it, and the request is held for a representative call-back. Once confirmed, the admin can add the new number to the family's record. |
| SMS not arriving | "Resend" after 60 s (max 3 per hour), then email code if the family has an email, then the representative option. |
| Family wants to change its registered number | Treated as an `edit_family` request; it always needs a representative call-back or an executive visit before approval, because changing the number changes who can verify. |
| The person on the phone is not the family head | Allowed. Any member with access to a family number can send a request; the admin sees who they said they are. |

### 4.4 Removal requests get extra care

Removing a member (death, marriage into another family, moving out) cannot be undone easily in people's minds, even though the record is kept. So:

- The request must give a reason.
- Admins see a warning banner; with two or more admins, removal can require a second admin's approval (optional, see [13](13-open-decisions.md)).
- For "married into another family", the member is moved, not deleted, and the receiving family's number can be asked to confirm.

## 5. Abuse and how it is limited

| Threat | Safeguard |
| --- | --- |
| Someone requests codes again and again to annoy a family | Max 3 codes per family per hour and 6 per day; invisible CAPTCHA (e.g. Cloudflare Turnstile, free) before sending |
| SMS pumping (bots triggering paid SMS to premium numbers) | Codes go only to numbers already stored, or for new families only to Indian mobile numbers (+91, 10 digits, starting 6–9); per-IP and global daily caps with an alert to admins |
| Guessing the code | 6 digits, 5 tries, 10-minute expiry |
| Learning a family's number by browsing | Only the last 2 digits are shown, only inside the request flow |
| Relative with the family phone sends a false change | Admin review with before/after view; history keeps old values; easy revert |
| Fake new families | Representative call-back before approval |
| Executive account misused | Village scope, admin approval, audit log of every entry |
| Replay of a token | Token bound to one family, expires in 30 minutes, stored hash checked server-side |

## 6. Technical design

- **Edge Functions** (Supabase, Deno): `otp-request`, `otp-verify`, `submit-change-request`, `request-status`. The browser never talks to the SMS provider directly and never sees stored numbers.
- **SMS provider:** any Indian provider with an OTP API, called from `otp-request`, for example MSG91, Twilio Verify or Firebase Phone Auth. The provider generates and checks the code where it supports that; otherwise the function stores a hashed code with an expiry.
- **India DLT:** before sending SMS in India, the samaj (or Dev, as the sender) must register as a principal entity on a telecom DLT portal, register a sender ID (e.g. `CHNGAM`) and the OTP message template. This is a few days of paperwork and a small fee; plan it in the first sprint. Most providers help with it.
- **Token:** `otp-verify` returns a signed JWT (HS256 with a server-side secret) holding `family_id`, `contact_id`, `verification_id`, `exp = now + 30 min`. `submit-change-request` checks the signature, expiry and that `verification_id` is unused or within its window.
- **Records:** `verifications` stores a salted hash of the phone, the family, timestamps and attempt counts, not the code.
- **Email fallback:** Supabase Auth email OTP or a plain SMTP email from the same Edge Function.
- **Alternative:** Supabase Auth's built-in phone sign-in (with its *Send SMS hook* for an Indian provider) can replace the custom OTP functions. It creates an auth user per phone, which is fine but means the public appears as "users" in Auth; the custom token keeps the public fully anonymous. Either works; the custom route is recommended for clarity.

## 7. Cost estimate

Assume 50 requests a week, 1.5 SMS each on average: about 300 SMS a month. At typical Indian transactional SMS rates this is a small monthly amount (well under the ₹1,000 target in [01](01-srs.md#4-non-functional-requirements)), plus the one-time DLT registration. Confirm exact prices with the chosen provider before launch.

## 8. If there is no SMS budget at launch

Launch with **G (representative call-back) for every public request** and **D (email code)** where available, and keep the code path switched off by a setting. Turn on SMS codes once DLT registration is done. The request screens stay the same; only the verification step changes.
