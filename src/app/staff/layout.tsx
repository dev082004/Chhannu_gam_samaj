import type { Metadata } from "next";
import Link from "next/link";
import { getStaffRaw } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { signOut } from "./auth-actions";

export const metadata: Metadata = { title: "સ્ટાફ", robots: { index: false, follow: false, nocache: true } };

/** Navigation only. Every staff page and action checks the sign-in itself with requireStaff. */
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const s = staffT(lang);
  const me = await getStaffRaw();
  const ready = me && (!me.totp_secret || me.mfa_ok) && !me.must_change_password && !(me.role === "admin" && !me.totp_secret);
  return (
    <div className="staff">
      {ready && (
        <nav className="staff-nav" aria-label={s("staff_area")}>
          <Link href="/staff">{s("queue")}</Link>
          <Link href="/staff/entry">{s("entry")}</Link>
          {me.role === "admin" && <Link href="/staff/content">{s("content")}</Link>}
          {me.role === "admin" && <Link href="/staff/people">{s("people")}</Link>}
          <Link href="/staff/audit">{s("audit")}</Link>
          <Link href="/staff/security">{s("security")}</Link>
          <form action={signOut} style={{ display: "inline" }}>
            <button type="submit" className="btn secondary small">{s("sign_out")}</button>
          </form>
        </nav>
      )}
      {children}
    </div>
  );
}
