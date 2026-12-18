// Fixed lists from docs/03-data-model.md, with Gujarati and English labels.
export type Bi = { gu: string; en: string };

export const RELATIONS: Record<string, Bi> = {
  self: { gu: "પોતે (વડા)", en: "Self (head)" },
  wife: { gu: "પત્ની", en: "Wife" },
  husband: { gu: "પતિ", en: "Husband" },
  son: { gu: "પુત્ર", en: "Son" },
  daughter: { gu: "પુત્રી", en: "Daughter" },
  daughter_in_law: { gu: "પુત્રવધૂ", en: "Daughter-in-law" },
  son_in_law: { gu: "જમાઈ", en: "Son-in-law" },
  grandson: { gu: "પૌત્ર", en: "Grandson" },
  granddaughter: { gu: "પૌત્રી", en: "Granddaughter" },
  father: { gu: "પિતા", en: "Father" },
  mother: { gu: "માતા", en: "Mother" },
  brother: { gu: "ભાઈ", en: "Brother" },
  sister: { gu: "બહેન", en: "Sister" },
  brother_wife: { gu: "ભાભી", en: "Brother's wife" },
  nephew: { gu: "ભત્રીજો", en: "Nephew" },
  niece: { gu: "ભત્રીજી", en: "Niece" },
  other: { gu: "અન્ય", en: "Other" },
};

export const GENDERS: Record<string, Bi> = {
  male: { gu: "પુરુષ", en: "Male" },
  female: { gu: "સ્ત્રી", en: "Female" },
  other: { gu: "અન્ય", en: "Other" },
};

export const MARITAL: Record<string, Bi> = {
  unmarried: { gu: "અપરણિત", en: "Unmarried" },
  married: { gu: "પરણિત", en: "Married" },
  widowed: { gu: "વિધુર / વિધવા", en: "Widowed" },
  divorced: { gu: "છૂટાછેડા", en: "Divorced" },
  separated: { gu: "અલગ", en: "Separated" },
};

// Ordered: used for "education at least" in matrimony search.
export const EDUCATION: Record<string, Bi> = {
  none: { gu: "અભ્યાસ નથી / નાનું બાળક", en: "None / young child" },
  primary: { gu: "પ્રાથમિક", en: "Primary" },
  secondary: { gu: "માધ્યમિક (ધો. ૧૦)", en: "Secondary (Std 10)" },
  higher_secondary: { gu: "ઉચ્ચ માધ્યમિક (ધો. ૧૨)", en: "Higher secondary (Std 12)" },
  diploma: { gu: "ડિપ્લોમા / ITI", en: "Diploma / ITI" },
  graduate: { gu: "સ્નાતક", en: "Graduate" },
  postgraduate: { gu: "અનુસ્નાતક", en: "Postgraduate" },
  doctorate: { gu: "ડોક્ટરેટ (PhD)", en: "Doctorate (PhD)" },
  professional: { gu: "વ્યાવસાયિક (CA, MBBS, LLB…)", en: "Professional (CA, MBBS, LLB…)" },
};
export const EDUCATION_RANK: Record<string, number> = {
  none: 0, primary: 1, secondary: 2, higher_secondary: 3, diploma: 4, graduate: 5, professional: 5, postgraduate: 6, doctorate: 7,
};

export const OCCUPATIONS: Record<string, Bi> = {
  student: { gu: "વિદ્યાર્થી", en: "Student" },
  farming: { gu: "ખેતી", en: "Farming" },
  business: { gu: "વેપાર / ધંધો", en: "Business" },
  private_job: { gu: "ખાનગી નોકરી", en: "Private job" },
  government_job: { gu: "સરકારી નોકરી", en: "Government job" },
  professional: { gu: "વ્યાવસાયિક", en: "Professional" },
  homemaker: { gu: "ગૃહિણી", en: "Homemaker" },
  retired: { gu: "નિવૃત્ત", en: "Retired" },
  other: { gu: "અન્ય", en: "Other" },
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

/** Red-cell compatibility: patient group -> donor groups that can give to them. */
export const CAN_RECEIVE_FROM: Record<string, string[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
};

export const EVENT_TYPES: Record<string, Bi> = {
  meeting: { gu: "બેઠક / સભા", en: "Meeting" },
  festival: { gu: "તહેવાર / સ્નેહ મિલન", en: "Festival / get-together" },
  felicitation: { gu: "સન્માન સમારોહ", en: "Felicitation" },
  health_camp: { gu: "આરોગ્ય શિબિર", en: "Health camp" },
  other: { gu: "અન્ય", en: "Other" },
};

export const PROGRAM_CATEGORIES: Record<string, Bi> = {
  education: { gu: "શિક્ષણ", en: "Education" },
  medical: { gu: "તબીબી", en: "Medical" },
  financial_aid: { gu: "આર્થિક સહાય", en: "Financial aid" },
  felicitation: { gu: "સન્માન", en: "Felicitation" },
  other: { gu: "અન્ય", en: "Other" },
};

export const PROGRAM_STATUS: Record<string, Bi> = {
  open: { gu: "ખુલ્લી", en: "Open" },
  closed: { gu: "બંધ", en: "Closed" },
  always_open: { gu: "હંમેશા ખુલ્લી", en: "Always open" },
};

export const REMOVE_REASONS: Record<string, Bi> = {
  deceased: { gu: "અવસાન", en: "Passed away" },
  married_out: { gu: "લગ્ન કરીને બીજા પરિવારમાં ગયા", en: "Married into another family" },
  moved_out: { gu: "સમાજમાંથી બહાર ગયા", en: "Moved out of the samaj" },
  duplicate: { gu: "બે વાર નોંધાયેલ", en: "Listed twice" },
  other: { gu: "અન્ય", en: "Other" },
};

export const REQUEST_KINDS: Record<string, Bi> = {
  new_family: { gu: "નવો પરિવાર", en: "New family" },
  add_member: { gu: "નવો સભ્ય", en: "Add member" },
  edit_member: { gu: "સભ્યની માહિતીમાં સુધારો", en: "Edit member" },
  remove_member: { gu: "સભ્ય દૂર કરો", en: "Remove member" },
  edit_family: { gu: "પરિવારની માહિતીમાં સુધારો", en: "Edit family" },
};

export const REQUEST_STATUS: Record<string, Bi> = {
  draft: { gu: "ડ્રાફ્ટ", en: "Draft" },
  pending: { gu: "મંજૂરી બાકી", en: "Waiting for approval" },
  needs_info: { gu: "વધુ માહિતી જોઈએ", en: "More information needed" },
  approved: { gu: "મંજૂર", en: "Approved" },
  rejected: { gu: "નામંજૂર", en: "Not approved" },
  withdrawn: { gu: "પાછી ખેંચી", en: "Withdrawn" },
  superseded: { gu: "નવી વિનંતીમાં જોડાઈ", en: "Replaced by a newer request" },
};

/** Member fields a request can set, in paper-form order. */
export const MEMBER_FIELDS = [
  "full_name_gu", "full_name_en", "relation_to_head", "gender", "birth_date", "birth_year",
  "marital_status", "vatan_village_id", "vatan_text", "mosal_village_id", "mosal_text",
  "education_level", "education_detail", "blood_group", "occupation_category", "occupation_detail",
  "work_location", "current_city_text", "mobile", "show_in_matrimony", "blood_donor_opt_in", "show_phone",
] as const;

export const FAMILY_FIELDS = [
  "village_id", "zone_id", "address_line", "post_office", "taluka", "district", "pincode", "landline",
] as const;
