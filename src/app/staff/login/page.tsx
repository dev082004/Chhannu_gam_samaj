import { redirect } from "next/navigation";
import { getStaff } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { turnstileSiteKey } from "@/lib/turnstile";
import { Turnstile } from "@/components/Turnstile";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";
import { signIn } from "../auth-actions";

const ERR = { failed: "login_failed", too_many: "too_many", bot: "bot" } as const;

export default async function StaffLogin({ searchParams }: { searchParams: SP }) {
  if (await getStaff()) redirect("/staff");
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const e = ERR[param(sp.e) as keyof typeof ERR];
  const siteKey = await turnstileSiteKey();
  return (
    <div style={{ maxWidth: 420, margin: "0 auto" }}>
      <h1>{s("login_title")}</h1>
      {e && <div className="error" role="alert">{s(e)}</div>}
      <form action={signIn} className="card">
        <label htmlFor="email">{s("email")}</label>
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={200} />
        <label htmlFor="password">{s("password")}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
        {siteKey && <Turnstile siteKey={siteKey} lang={lang} />}
        <button className="btn" type="submit">{s("sign_in")}</button>
      </form>
    </div>
  );
}
