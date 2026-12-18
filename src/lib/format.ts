import { type Lang, num } from "./i18n";

const GU_MONTHS = ["જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન", "જુલાઈ", "ઓગસ્ટ", "સપ્ટેમ્બર", "ઓક્ટોબર", "નવેમ્બર", "ડિસેમ્બર"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12-18" or "2026-12-18T10:00" -> "18 ડિસેમ્બર 2026" / "18 December 2026". */
export function formatDate(value: string | null | undefined, lang: Lang, short = false): string {
  if (!value) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return value;
  const months = lang === "gu" ? GU_MONTHS : EN_MONTHS;
  let month = months[Number(m[2]) - 1] ?? "";
  if (short) month = month.slice(0, lang === "gu" ? 4 : 3);
  return `${num(Number(m[3]), lang)} ${month} ${num(m[1], lang)}`;
}

export function formatTime(value: string | null | undefined, lang: Lang): string {
  const m = value ? /T(\d{2}):(\d{2})/.exec(value) : null;
  if (!m) return "";
  let h = Number(m[1]);
  const ampm = h >= 12 ? (lang === "gu" ? "બપોર પછી" : "PM") : lang === "gu" ? "સવારે" : "AM";
  h = h % 12 || 12;
  return lang === "gu" ? `${ampm} ${num(h, lang)}:${num(m[2], lang)}` : `${h}:${m[2]} ${ampm}`;
}

/** Today's date in India (UTC+5:30), as YYYY-MM-DD. */
export function todayIST(): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
export function nowLocalIST(): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 16);
}

/** Age in whole years from a birth date or birth year. Never stored. */
export function ageOf(m: { birth_date?: string | null; birth_year?: number | null }): number | null {
  const today = todayIST();
  if (m.birth_date) {
    const [y, mo, d] = m.birth_date.split("-").map(Number);
    const [ty, tm, td] = today.split("-").map(Number);
    let a = ty - y;
    if (tm < mo || (tm === mo && td < d)) a--;
    return a >= 0 ? a : null;
  }
  if (m.birth_year) return Number(today.slice(0, 4)) - m.birth_year;
  return null;
}

/** Shows only the last two digits: ******21 */
export function maskPhone(p: string): string {
  const digits = p.replace(/\D/g, "");
  return digits.length >= 2 ? `******${digits.slice(-2)}` : "";
}

/** Accepts 98765 43210, +91 98765-43210, 098765 43210. Returns +91XXXXXXXXXX or null. */
export function normalizeIndianMobile(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

export function telHref(p: string) {
  return `tel:${p.replace(/[^\d+]/g, "")}`;
}
export function waHref(p: string, text?: string) {
  const d = p.replace(/\D/g, "");
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
export function displayPhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  return p;
}
