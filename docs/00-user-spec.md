# 00 · User specification

**Project:** Channu Gam Samaj website (છન્નુ ગામ સમાજ)
**Organisation on the paper form:** શ્રી છન્નુ ગામ કડવા પાટીદાર કેળવણી સંસ્થા, ભરૂચ (Shri Chhannu Gam Kadva Patidar Kelavani Sanstha, Bharuch)
**Status:** Draft v0.1 for review · 2026-12-18
**Owner:** Dev Patel

This document says what the website is for, who will use it, and what each page does, in plain language. The other documents in `docs/` turn this into requirements, designs, a data model and a plan.

---

## 1. Why the website exists

The samaj was formed by **96 villages** (છન્નુ = ninety-six), and today **48 of them are active**. The website works with the 48 active villages and keeps the other 48 on record for history, native-village (vatan) and maternal-village (mosal) details. Today, news about events, the samaj's welfare programs and each family's details travel by word of mouth, WhatsApp forwards and paper forms (the *કૌટુંબિક માહિતી પત્રક*, see [03 · Data model](03-data-model.md#1-the-paper-form)).

The website gives every member family one place to:

1. **Know what is happening:** upcoming and past events and meetings.
2. **Know what the samaj offers:** programs such as financial support for students' higher education.
3. **Know whom to contact:** the representative of their village, or of their zone in a big town.
4. **Find people in the samaj:** the member directory, organised by family, searchable by village, with matrimony-style and blood-group searches.
5. **Keep their own family's details correct**, without needing an account or a password, while admins make sure nothing wrong goes live.

Its main purpose, in Dev's words: *to give all awareness and information about what is going on in our samaj.*

## 2. Who uses it

The users range from villagers with basic phones and little reading confidence to members in tier-2 and tier-3 cities who are comfortable with apps.

| Persona | Who they are | Device and skills | What they want | Design consequences |
| --- | --- | --- | --- | --- |
| **Rameshbhai, village elder** (60+) | Family head in a small village | Low-cost Android phone, WhatsApp user, reads Gujarati slowly, no email | Know about the next meeting; see who the village representative is; add his grandson's name | Gujarati by default, large text and buttons, icons with every label, few choices per screen, phone-number based checks only |
| **Hetalben, homemaker** (35–50) | Manages family matters, looks for matches for relatives | Android phone, comfortable with WhatsApp and YouTube | Find a suitable groom or bride in the samaj; check programs for her children | Simple filters with dropdowns, not free text; share results on WhatsApp |
| **Kunal, student** (18–24) | Studying in Vadodara or Surat | Smartphone, English and Gujarati | Apply for or learn about the education support program; check events | Program cards with clear eligibility and contact; English toggle |
| **Nileshbhai, working professional** (30–45) | Lives in Ahmedabad, Bharuch or abroad | Smartphone and laptop | Find a B+ blood donor near his native village urgently; update his family's details | Fast blood search from the home page; desktop layout as well |
| **Village representative / executive** (data entry) | Volunteer who collects family forms | Smartphone or laptop, moderate skills | Enter many families quickly in the same layout as the paper form | Executive login; form mirrors the paper form row by row |
| **Admin** (2–5 trustees or office bearers) | Approves every change to the member list | Smartphone or laptop | See pending requests, compare old and new values, approve or reject | Admin login; a clear queue; who approved what is recorded |

## 3. Principles

1. **Gujarati first.** Every page opens in Gujarati. A clearly visible **English / ગુજરાતી** button switches language on every page and the choice is remembered.
2. **Mobile first.** Designed for a 360 px wide phone on a slow connection, then laid out for tablets and desktop.
3. **Nothing to learn.** One main action per section, big buttons with icons, no jargon, no hidden gestures. A villager should succeed without help.
4. **No account for the public.** Anyone can read and search. Changes to the member list need a short phone check, not a password.
5. **Nothing goes live without an admin.** Every new, edited or removed member waits for an admin's approval, and the approving admin's name is kept.
6. **Respect people's details.** The directory is public by Dev's choice, so the design limits what is shown, keeps contact numbers behind safeguards and lets families opt out of matrimony and blood listings. See [08 · Privacy and consent](08-privacy-and-consent.md).

## 4. What the website has

```mermaid
flowchart TD
  Home[Home page] --> Events[Events page]
  Home --> Programs[Programs page]
  Home --> Villages[Villages and representatives]
  Home --> Members[Member directory]
  Home --> Blood[Blood search]
  Members --> Family[Family details]
  Members --> Matri[Matrimony search]
  Members --> Request[Add / edit / remove request]
  Admin[Admin login] --> Queue[Approval queue]
  Exec[Executive login] --> Entry[Family data entry form]
  Entry --> Queue
  Request --> Queue
  Queue --> Members
```

### 4.1 Home page (in this order, top to bottom)

1. **Header:** samaj name and logo, the language button, and a menu (☰) on phones.
2. **Quick links row** (big icon buttons): *રક્તદાતા શોધો* (Find blood donor), *સભ્ય શોધો* (Find a member), *પ્રતિનિધિ* (Representative), *કાર્યક્રમો* (Events).
3. **Photo carousel:** 5–6 photos of samaj events, swipeable, auto-advancing, with pause, dots and captions.
4. **Events:** 2–3 **upcoming** events, then 2–3 **past** events or meetings, each as a small card with date, title and place. A **“બધા કાર્યક્રમો જુઓ” (See all events)** button opens the Events page.
5. **Programs:** 1–2 program cards (for example *ઉચ્ચ શિક્ષણ માટે આર્થિક સહાય*, financial support for higher education). Each card shows a short summary and can be **expanded in place** to show eligibility, benefits, how to apply, documents needed, deadline and contact. **“બધી યોજનાઓ જુઓ” (See all programs)** opens the Programs page.
6. **Villages map:** one image of the map of the 48 active villages. Under it, a **village selector**. Picking a village shows its representative(s); for a big town, the user first picks a **zone** and sees that zone's representative. Each representative shows name, photo (optional), and **Call** and **WhatsApp** buttons.
7. **Member list preview:** a short table (about 10 family heads) with limited columns (name, village, number of members). **“આખી યાદી જુઓ” (See full list)** opens the Member directory.
8. **Add or update family details:** a short call-to-action under the member preview that starts the add / edit / remove request flow (section 4.6).
9. **Footer:** contact, about the samaj, privacy note, and a small *Admin / Executive login* link.

### 4.2 Events page

All events, split into **Upcoming** and **Past**, newest first, filterable by year and type (meeting, festival, felicitation, health camp, etc.). Each event has a detail view: date, time, place with map link, description, photos, and for past meetings a short summary or minutes if the samaj wants to publish them. Share on WhatsApp.

### 4.3 Programs page

All welfare programs (education support, medical help, felicitation, scholarships, etc.) as expandable cards, with an *Open* / *Closed* badge, eligibility, benefits, how to apply, documents, deadline and contact person. Programs are informational; online applications are out of scope for version 1 (see [12 · Project plan](12-project-plan.md)).

### 4.4 Villages and representatives

The same map and selector as the home page, plus a list of the 48 active villages grouped by taluka. Inactive villages do not appear in the selector or the map. Village and zone data and representatives are **static content** edited by an admin, not entered by the public.

### 4.5 Member directory

- **Browse by village:** pick a village (or type its name) and see the list of **families**. Each family shows its **head (વડા)** first, with the members listed under him or her.
- **Family card:** tapping a family opens the details of every member of that family, in the same order as the paper form.
- **Matrimony search (સગપણ શોધ):** filters for gender, age range, marital status (unmarried only by default), education level, village, native village (vatan), maternal village (mosal) and occupation. Example from Dev: *a girl who is a graduate, from village XYZ, under 25.* Results show member cards; contact goes through the family head or the village representative (see [08](08-privacy-and-consent.md)).
- **Blood search (રક્તદાતા શોધ):** pick a blood group and a village; results show donors in that village first, then nearby villages. Option to include compatible groups (for example O+ for a B+ patient). Also reachable from the home page quick link.
- **Everyone can search.** No login is needed for any search.

### 4.6 Add, edit or remove a member (public, no login)

Example: Dev wants to add his newborn son.

1. Dev taps **“પરિવારમાં સભ્ય ઉમેરો / સુધારો” (Add or update a family member)**.
2. He picks his village and his family (by head's name), or chooses **“નવો પરિવાર” (New family)** if his family is not listed.
3. **Identity check:** he selects which family member he is and gets a one-time code by SMS on the mobile number already saved for his family. He types the code. (Details and fallbacks: [05 · Identity verification](05-identity-verification.md).)
4. He fills in the new member's details, or edits or removes an existing member, with a reason for removal (death, marriage into another family, duplicate, other).
5. He reviews and sends. The screen says the request is waiting for an admin, and gives a reference number.
6. An admin approves or rejects it. Only then does the member list change. The family can see the status by reference number.

### 4.7 Executive data entry (login)

Executives are data-entry volunteers. After logging in, they get a **family form laid out like the paper form**: family section at the top, a member table of up to 9+ rows, and the footer fields (collecting representative's name, date, and a checkbox recording that the paper form was signed by the head). They can save a draft and submit. Their entries go to the same admin approval queue (Dev can choose to let trusted executives publish directly; see [13 · Open decisions](13-open-decisions.md)).

### 4.8 Admin area (login)

Admins see a queue of pending requests (new family, new member, edit, remove) with the old and new values side by side, who sent it and how they were verified. They can approve, reject with a reason, or ask for correction. The live list shows which admin approved each change and when. Admins also manage events, programs, carousel photos, villages, zones, representatives, executives and other admins.

## 5. Out of scope for version 1

- Online applications or payments for programs and donations.
- Member accounts or profiles that people log in to.
- Chat between members.
- Native mobile apps (the site works well on phones and can be added to the home screen).
- Languages other than Gujarati and English.

## 6. How this differs from the first draft site

A first version of the site already exists (built on 2026-12-14, kept in the project files, not yet pushed to this repository). The new requirements change it as follows:

| Area | First draft | This spec |
| --- | --- | --- |
| Members | One flat table of individuals (name, father's name, birth year, village, location, blood group) | Families with a family ID and head, members linked to the family, all paper-form fields |
| Events vs programs | "Programs" meant events | **Events** (meetings, festivals) and **Programs** (welfare schemes) are separate |
| Villages | Free text village | Fixed list of the 96 original villages with 48 marked active, zones for big towns, representatives, map |
| Who can change data | Anyone sends a request with a consent tick | Phone check of the requester, then admin approval; executives with login for bulk entry |
| Roles | Admin only | Public, executive, admin |
| Audit | `reviewed_by` on a request | Full change history with requester, verifier, approving admin and before/after values |
| Search | Text search and village filter; blood page | Village → family → members; matrimony filters; blood near my village |
| Privacy | No phone or address collected | Paper form needs phone, address, email; field-level visibility and opt-ins proposed |

## 7. Glossary

| Gujarati | English | Meaning here |
| --- | --- | --- |
| સમાજ (samaj) | community | The Kadva Patidar community of originally 96 villages, 48 active today |
| કુટુંબ / પરિવાર | family | One household on one paper form |
| કુટુંબના વડા (vada) | head of family | The first row of the form; the family is listed under this person |
| વતન (vatan) | native village | The family's ancestral village |
| મોસાળ (mosal) | maternal village | The village of the member's mother's family |
| પ્રતિનિધિ | representative | Volunteer responsible for a village or zone |
| ઝોન | zone | A part of a big town with its own representative |
| મુ.પો. / તા. / જી. | village–post office / taluka / district | Address parts on the form |
| કાર્યક્રમ | event | A meeting, festival or function |
| યોજના | program / scheme | A welfare program, such as education support |
| સગપણ | match (matrimony) | Matrimony-style search |
