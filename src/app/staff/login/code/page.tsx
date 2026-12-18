import { redirect } from "next/navigation";
import { getStaffRaw } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";
import { enterStaffCode, signOut } from "../../auth-actions";

export default async function StaffCode({ searchParams }: { searchParams: SP }) {
  const me = await getStaffRaw();
  if (!me) redirect("/staff/login");
  if (!me.totp_secret || me.mfa_ok) redirect("/staff");
  const sp = await searchParams;
  const s = staffT(await getLang());
  const e = param(sp.e);
  return (
    <div style={{ maxWidth: 420, margin: "0 auto" }}>
      <h1>{s("code_title")}</h1>
      {e === "code_wrong" && <div className="error" role="alert">{s("code_wrong")}</div>}
      {e === "too_many" && <div className="error" role="alert">{s("too_many")}</div>}
      <form action={enterStaffCode} className="card">
        <p>{s("code_help")}</p>
        <label htmlFor="code">{s("code")}</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus />
        <button className="btn" type="submit">{s("confirm")}</button>
      </form>
      <form action={signOut}><button className="btn secondary small" type="submit">{s("sign_out")}</button></form>
    </div>
  );
}
