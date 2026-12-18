# 02 · UX and information architecture

Design for a villager on a ₹8,000 Android phone first, then make it comfortable on a laptop.

---

## 1. Design rules for low-tech-comfort users

1. **Gujarati first, plain words.** Use everyday Gujarati, not formal or English-mixed jargon: *સભ્ય ઉમેરો* (add member), not *એન્ટ્રી સબમિટ કરો*.
2. **Icon + word on every button.** Never an icon alone, never a word alone for main actions.
3. **Big and spaced.** Base text 18 px, headings 22–28 px, buttons at least 48 px tall and full width on phones, 8 px between tap targets.
4. **One thing per screen in forms.** Long forms become short steps with a progress line (*પગલું ૨ / ૪*).
5. **Choose, don't type.** Dropdowns, chips and date pickers for village, relation, education, blood group, marital status. Free text only for names and details.
6. **Familiar patterns.** Call and WhatsApp buttons look like the phone's own; the share button opens WhatsApp first.
7. **Always a way back.** A visible *પાછા* (Back) button and the header logo returns home. No dead ends.
8. **Say what happened.** After every action, a clear message in a coloured box with a tick or cross, in simple words, and what to do next.
9. **Forgiving inputs.** Accept phone numbers with spaces, +91 or leading 0; accept dates as day/month/year; accept English or Gujarati spellings of village names.
10. **No surprises.** No pop-ups on load, no auto-playing sound, no infinite scroll that hides the footer.
11. **Respect weak networks.** Show a loading skeleton within 300 ms; keep form data if the connection drops; show "No internet, we'll try again" rather than a blank screen.
12. **Help on hand.** Every form screen has *મદદ જોઈએ છે?* (Need help?) with the village representative's Call/WhatsApp button.

## 2. Visual style

- Warm, respectful palette: deep saffron or maroon (echoing the form's red-brown print) as the primary colour, cream background, dark text. Final colours from the samaj logo when available.
- Fonts: **Noto Sans Gujarati** or **Hind Vadodara** for Gujarati, **Noto Sans** for English, both self-hosted and subset to keep pages light.
- Cards with clear borders and light shadow; one accent colour for primary buttons; red only for removal and errors.
- Dark mode is not needed in version 1.

## 3. Sitemap

```mermaid
flowchart LR
  H["/ Home"] --> E["/events"]
  E --> ED["/events/:slug"]
  H --> P["/programs"]
  P --> PD["/programs#slug (expanded card)"]
  H --> V["/villages"]
  V --> VD["/villages/:id (and zone)"]
  H --> M["/members"]
  M --> MF["/members/family/:familyCode"]
  M --> MS["/members/matrimony"]
  H --> B["/blood"]
  H --> R["/request (add / edit / remove)"]
  R --> RS["/request/status"]
  H --> A["/staff/login"]
  A --> AQ["/staff/queue (admin)"]
  A --> AC["/staff/content (admin)"]
  A --> AS["/staff/people (admin)"]
  A --> XE["/staff/entry (executive)"]
  H --> PR["/privacy"]
  H --> AB["/about"]
```

Every route accepts `?lang=gu|en`.

## 4. Navigation

- **Phone:** sticky header with logo + name (left), language button, menu (☰). The menu opens a full-height list: Home, Events, Programs, Villages, Members, Blood search, Add/update family, About, Privacy. A **bottom bar** with 4 big icons (Home, Members, Blood, Representative) stays visible on public pages, because it is easier to reach with a thumb.
- **Desktop (≥ 1024 px):** full horizontal menu in the header, no bottom bar, content max width 1200 px.
- The language button reads **English** when the page is in Gujarati and **ગુજરાતી** when in English, so the user sees the language they can switch to, in that language.

## 5. Breakpoints

| Name | Width | Layout |
| --- | --- | --- |
| Phone | < 600 px | single column, full-width cards, bottom bar |
| Tablet | 600–1023 px | two-column card grids, map and selector side by side in landscape |
| Desktop | ≥ 1024 px | three-column grids, tables instead of cards in the directory and admin queue |

## 6. Page designs

Wireframes are for phones; the desktop note follows each.

### 6.1 Home

```
┌──────────────────────────────┐
│ [logo] છન્નુ ગામ સમાજ  [English] ☰ │
├──────────────────────────────┤
│ [🩸 રક્તદાતા] [👥 સભ્ય] [📞 પ્રતિનિધિ] [📅 કાર્યક્રમ] │  quick links (2×2 grid)
├──────────────────────────────┤
│        [ photo carousel ]     │  16:9, swipe, dots
│        ● ○ ○ ○ ○             │
├──────────────────────────────┤
│ આવનારા કાર્યક્રમો            │
│ ┌ 26 જાન્યુ · સ્નેહ મિલન · ભરૂચ ┐ │
│ ┌ 14 ફેબ્રુ · સામાન્ય સભા … ┐   │
│ તાજેતરના કાર્યક્રમો / બેઠકો     │
│ ┌ 20 ડિસે · કારોબારી બેઠક … ┐   │
│ [ બધા કાર્યક્રમો જુઓ → ]        │
├──────────────────────────────┤
│ સમાજની યોજનાઓ                │
│ ┌ 🎓 ઉચ્ચ શિક્ષણ સહાય    [ખુલ્લી]┐│
│ │ ટૂંકી માહિતી…   [વધુ જુઓ ▼] ││  expands in place
│ └──────────────────────────┘│
│ [ બધી યોજનાઓ જુઓ → ]           │
├──────────────────────────────┤
│ ૯૬ ગામોનો નકશો                │
│   [ map image, pinch-zoom ]   │
│ ગામ પસંદ કરો: [ ▼ ગામ શોધો… ]  │
│ (ઝોન પસંદ કરો: [ ▼ ]) if town │
│ ┌ પ્રતિનિધિ: રમેશભાઈ પટેલ     ┐ │
│ │ [📞 ફોન કરો] [💬 વોટ્સએપ]   │ │
├──────────────────────────────┤
│ સભ્ય યાદી                    │
│ વડા        ગામ       સભ્યો     │
│ …          …         5        │
│ [ આખી યાદી જુઓ → ]            │
│ ┌ તમારા પરિવારની માહિતી ઉમેરો / સુધારો ┐ │
├──────────────────────────────┤
│ footer: સંપર્ક · ગોપનીયતા · સ્ટાફ લૉગિન │
└──────────────────────────────┘
[🏠 ઘર] [👥 સભ્ય] [🩸 રક્ત] [📞 પ્રતિનિધિ]   bottom bar
```

Desktop: carousel full width at 21:9; events and programs side by side; map on the left, selector and representative card on the right; member preview as a real table.

### 6.2 Program card (expanded)

```
┌ 🎓 ઉચ્ચ શિક્ષણ માટે આર્થિક સહાય          [ખુલ્લી] ┐
│ સમાજના વિદ્યાર્થીઓને સ્નાતક/અનુસ્નાતક અભ્યાસ…   │
│ ▸ કોણ અરજી કરી શકે (eligibility)             │
│ ▸ શું મળશે (benefits)                        │
│ ▸ કેવી રીતે અરજી કરવી (how to apply)          │
│ ▸ જરૂરી દસ્તાવેજો (documents)                 │
│ છેલ્લી તારીખ: 31 માર્ચ 2027                    │
│ સંપર્ક: … [📞] [💬]          [▲ ઓછું બતાવો]    │
└──────────────────────────────────────────────┘
```

Only one card is expanded at a time on phones. The card uses a native `<details>` element (or equivalent with `aria-expanded`) so it works without JavaScript.

### 6.3 Villages and representatives

- The map image is the samaj's own map of the 48 active villages (or the original 96 map with inactive villages greyed out; see [13](13-open-decisions.md)). It opens in a zoomable viewer; numbered markers can be overlaid using `villages.map_x/map_y` (could-have).
- The selector is a searchable list: typing *ભ* or *bh* shows every village whose Gujarati or English name starts that way. Big towns show a second step: *તમારો ઝોન પસંદ કરો*, each zone with its area description in words (for example, the roads or societies it covers). Names shown in the wireframes in this document are samples.
- The result card shows each representative: photo or initials, name, role, Call and WhatsApp buttons. If a village has none yet, it shows the samaj office contact.

### 6.4 Member directory

```
┌ સભ્ય શોધો ─────────────────────┐
│ [🔍 નામ અથવા પરિવાર નંબર      ] │
│ ગામ: [ ▼ બધા ગામ ]  ઝોન: [ ▼ ]  │
│ [ સગપણ શોધ ]  [ રક્તદાતા શોધ ]   │
├──────────────────────────────┤
│ ગામ: XYZ · 124 પરિવાર           │
│ ┌ 👤 રમેશભાઈ નાથાભાઈ પટેલ (વડા) ┐│
│ │  CG-047-0123 · 5 સભ્યો        ││
│ │  • ગીતાબેન (પત્ની)            ││
│ │  • કુણાલ (પુત્ર)               ││
│ │  • હેતલ (પુત્રી)               ││
│ │  [ પરિવારની વિગત જુઓ → ]       ││
│ └──────────────────────────┘│
│ [ વધુ બતાવો ]                    │
└──────────────────────────────┘
```

**Family card** (`/members/family/CG-047-0123`): header with head's name, family code, village/zone and "Last updated" date; then one block per member with the public fields; then *આ પરિવારની માહિતી સુધારો* (Update this family) which starts the request flow pre-selected to this family; and the village representative's contact.

Desktop: the family list is a table (head, family code, village, members, last updated); clicking a row opens the family card in a side panel.

### 6.5 Matrimony search

- A filter panel of dropdowns and chips: *છોકરો / છોકરી* (gender), age from–to (two number pickers, default 18–30), *શિક્ષણ ઓછામાં ઓછું* (education at least), village, vatan, mosal, occupation, current city.
- Results as cards: name, age, education, occupation, village, vatan, mosal, and a *સંપર્ક* button that shows the contact allowed by policy (head's masked number with a "Show number" tap, or the representative).
- A visible note: *આ માહિતી પરિવારની સંમતિથી બતાવવામાં આવી છે.* (Shown with the family's consent.)

### 6.6 Blood search

```
┌ 🩸 રક્તદાતા શોધો ───────────────┐
│ બ્લડ ગ્રુપ:                      │
│ [A+][A−][B+][B−][AB+][AB−][O+][O−] │  big chips
│ ગામ: [ ▼ મારું ગામ ]              │
│ ☐ સુસંગત ગ્રુપ પણ બતાવો            │
├──────────────────────────────┤
│ તમારા ગામમાં (3)                  │
│ ┌ મહેશભાઈ પટેલ · B+ · XYZ  [📞] ┐ │
│ નજીકના ગામોમાં (7) …               │
│ બાકીના ગામોમાં (21) …               │
├──────────────────────────────┤
│ ⚠ હોસ્પિટલ/બ્લડ બેંક સાથે ખાતરી કરો │
└──────────────────────────────┘
```

The page URL updates with the chosen group and village so it can be shared on WhatsApp.

### 6.7 Request flow (add / edit / remove)

Steps, one per screen:

1. **What do you want to do?** Big tiles: *નવો સભ્ય ઉમેરો* (add member), *સભ્યની માહિતી સુધારો* (edit), *સભ્ય દૂર કરો* (remove), *નવો પરિવાર ઉમેરો* (new family).
2. **Find your family:** village → type head's name or family code → pick from results.
3. **Who are you?** Pick yourself from the family list or type your name and relation.
4. **Verify:** "We'll send a code to the number saved for your family: ******4321". Button: *કોડ મોકલો*. Enter 6-digit code (auto-filled on Android where supported). Fallbacks: send to another saved number, email code, or *પ્રતિનિધિ દ્વારા ખાતરી* (verification by representative). See [05](05-identity-verification.md).
5. **Details:** the member form (name, relation, gender, birth date or age, marital status, vatan, mosal, education, blood group, occupation, opt-ins). For edit, fields are pre-filled and changed fields are highlighted. For remove, a reason picker.
6. **Check and send:** summary in large text, consent tick, *મોકલો* (Send).
7. **Done:** green box with reference number *R-26-04821*, "An admin will check this. You can check the status anytime." Buttons: *સ્ટેટસ જુઓ*, *WhatsApp પર સાચવો* (send the reference to yourself).

### 6.8 Executive data-entry form

Mirrors the paper form so executives can copy row by row.

- **Desktop/tablet:** the same grid as the paper form. Family section on top (head's name, full address, phone, mobile, village/PO, taluka, district, email, samaj village, zone), then a table with columns *અ.નં., નામ, સંબંધ, જન્મ તારીખ/ઉંમર, પરણિત/અપરણિત, વતન, મોસાળ, શિક્ષણ, બ્લડ ગ્રુપ, વ્યવસાય/હોદો/સરનામું* plus *જાતિ (gender)* and opt-in ticks, 9 rows by default with *+ પંક્તિ ઉમેરો*. Footer: collected by (pre-filled with the executive's name), date, *વડાની સહી વાળું પત્રક છે* tick, upload scan.
- **Phone:** family section as fields, each member as a collapsible card numbered like the form.
- Keyboard-friendly: Tab moves across a row like the paper form; Enter adds a row at the end.
- Autosave to the device; *ડ્રાફ્ટ સાચવો* and *મંજૂરી માટે મોકલો* buttons.

### 6.9 Admin queue

- List of requests with badges: kind (new family / add / edit / remove), source (public / executive), verification (SMS ✓ / email ✓ / call pending), village, age of request.
- Request detail: two columns *હાલની માહિતી* (current) and *નવી માહિતી* (proposed), changed fields highlighted; requester and verification info; history of the family. Buttons: *મંજૂર* (approve), *નામંજૂર* (reject, reason required), *વધુ માહિતી જોઈએ* (needs info).
- After approval: "Approved by NAME at TIME" stays on the request and the family's history.

## 7. Bilingual behaviour

- All fixed text lives in one dictionary per language (`gu.json`, `en.json`). Missing English falls back to Gujarati, never to a key name.
- Dates: Gujarati month names in Gujarati mode (*૨૬ જાન્યુઆરી ૨૦૨૭*), English in English mode.
- Form validation messages are translated too.
- Layout must handle Gujarati text being longer or taller than English: no fixed-height buttons with text.

## 8. Accessibility checklist

- Semantic HTML landmarks; one `h1` per page.
- `lang="gu"` / `lang="en"` on `<html>`, switched with the language.
- Carousel: pause button, `aria-live="polite"` caption, reduced-motion respected.
- Colour is never the only signal (badges also have text).
- All images have alt text in both languages.
- Focus visible on every control; logical tab order on forms.

## 9. Content the samaj needs to provide

- Logo, 5–6 good photos, the map image of the 48 active villages (high resolution).
- List of all 96 villages with talukas, which 48 are active, which towns have zones, zone boundaries in words.
- Representatives with consent to show their numbers.
- Programs: full details in Gujarati (English optional).
- About text, office contact, privacy contact person.
