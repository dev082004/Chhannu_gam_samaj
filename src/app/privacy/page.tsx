import type { Metadata } from "next";
import { getT, pickLang } from "@/lib/i18n";
import { getSettings } from "@/lib/queries";
import type { SP } from "@/lib/view";
import { CONSENT } from "@/lib/consent";

export const metadata: Metadata = { title: "ગોપનીયતા" };

const TEXT = {
  gu: {
    shown: "જાહેરમાં શું દેખાય છે",
    shownBody: "નામ, ગામ, સંબંધ, ઉંમર (જન્મ તારીખ નહીં), વતન, મોસાળ, શિક્ષણ, વ્યવસાય અને રક્ત જૂથ. ૧૮ વર્ષથી નાના બાળકોનું ફક્ત નામ, સંબંધ અને જાતિ દેખાય છે.",
    hidden: "શું ક્યારેય જાહેરમાં દેખાતું નથી",
    hiddenBody: "સરનામું, જન્મ તારીખ અને સ્ટાફની નોંધ. ફોન નંબર પેજ પર હોતા નથી: રક્તદાતા અને સગપણ શોધમાં બટન દબાવવાથી એક સમયે એક જ નંબર દેખાય છે, મર્યાદા સાથે, અને દરેક વખત નોંધાય છે.",
    optins: "તમારી પસંદગી",
    optinsBody: "સગપણ શોધમાં દેખાવું, રક્તદાતા યાદીમાં દેખાવું અને પોતાનો નંબર બતાવવો, ત્રણેય દરેક સભ્ય માટે અલગ પસંદગી છે અને મૂળભૂત રીતે બંધ છે.",
    rights: "તમારા અધિકાર",
    rightsBody: "તમે કોઈપણ સમયે માહિતી સુધારવા, જાહેર યાદીમાંથી છુપાવવા કે દૂર કરવા વિનંતી કરી શકો છો. દરેક ફેરફાર એડમિન મંજૂર કરે છે અને નોંધાય છે.",
    consent: "વિનંતી મોકલતી વખતે આપવાની સંમતિ",
    grievance: "ફરિયાદ માટે સંપર્ક",
  },
  en: {
    shown: "What is public",
    shownBody: "Name, village, relation, age (not the birth date), vatan, mosal, education, occupation and blood group. Children under 18 show only name, relation and gender.",
    hidden: "What is never public",
    hiddenBody: "Address, birth date and staff notes. Phone numbers are not in the pages: in the blood donor and matrimony search a tap shows one number at a time, with a limit, and every reveal is logged.",
    optins: "Your choices",
    optinsBody: "Showing in matrimony search, showing as a blood donor, and showing one's own number are separate choices for each member, and all are off unless chosen.",
    rights: "Your rights",
    rightsBody: "You can ask to correct details, hide a member from public lists, or remove them at any time. Every change is approved by an admin and logged.",
    consent: "Consent given when sending a request",
    grievance: "Grievance contact",
  },
};


export default async function Privacy({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const s = await getSettings();
  const x = TEXT[lang];
  return (
    <>
      <h1>{t("privacy_title")}</h1>
      <h2>{x.shown}</h2><p>{x.shownBody}</p>
      <h2>{x.hidden}</h2><p>{x.hiddenBody}</p>
      <h2>{x.optins}</h2><p>{x.optinsBody}</p>
      <h2>{x.rights}</h2><p>{x.rightsBody}</p>
      <h2>{x.consent}</h2><blockquote className="card">{CONSENT[lang]}</blockquote>
      <h2>{x.grievance}</h2><p style={{ whiteSpace: "pre-line" }}>{pickLang(s, "privacy_contact", lang)}</p>
    </>
  );
}
