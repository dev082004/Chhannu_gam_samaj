import { cookies } from "next/headers";
import QRCode from "qrcode";
import { requireStaff, TOTP_SETUP_COOKIE } from "@/lib/auth";
import { verifyPayload } from "@/lib/crypto";
import { getEnv, sessionSecret } from "@/lib/env";
import { getLang } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";
import { changePassword, confirmTotp, signOut, startTotp } from "../auth-actions";

export default async function Security({ searchParams }: { searchParams: SP }) {
  const me = await requireStaff({ setup: true });
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const e = param(sp.e);
  const ok = param(sp.ok);
  const env = await getEnv();
  const pending = me.totp_secret ? null
    : await verifyPayload<{ sid: string; key: string }>(await sessionSecret(), (await cookies()).get(TOTP_SETUP_COOKIE)?.value);
  const key = pending && pending.sid === me.id ? pending.key : null;
  const label = encodeURIComponent(`${env.SITE_NAME || "Channu Gam Samaj"}:${me.email}`);
  const uri = key ? `otpauth://totp/${label}?secret=${key}&issuer=${encodeURIComponent(env.SITE_NAME || "Channu Gam Samaj")}&digits=6&period=30` : "";
  const qr = uri ? await QRCode.toString(uri, { type: "svg", margin: 1, width: 220 }) : "";

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <h1>{s("security_title")}</h1>
      {e && isSKey(e) && <div className="error" role="alert">{s(e)}</div>}
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok)}</div>}
      {me.must_change_password ? <div className="notice">{s("must_change")}</div> : null}
      {me.role === "admin" && !me.totp_secret ? <div className="notice">{s("need_totp")}</div> : null}

      <section className="card">
        <h2>{s("change_password")}</h2>
        <form action={changePassword}>
          <label htmlFor="current">{s("current_password")}</label>
          <input id="current" name="current" type="password" autoComplete="current-password" required maxLength={200} />
          <label htmlFor="next">{s("new_password")}</label>
          <input id="next" name="next" type="password" autoComplete="new-password" required minLength={12} maxLength={200} />
          <label htmlFor="next2">{s("new_password2")}</label>
          <input id="next2" name="next2" type="password" autoComplete="new-password" required minLength={12} maxLength={200} />
          <button className="btn" type="submit">{s("save")}</button>
        </form>
      </section>

      <section className="card">
        <h2>{s("totp_setup")}</h2>
        {me.totp_secret ? <p>{s("totp_on")}</p> : key ? (
          <form action={confirmTotp}>
            <p>{s("totp_steps")}</p>
            {/* QR made on the server from our own text; no outside service sees the key. */}
            <div aria-hidden dangerouslySetInnerHTML={{ __html: qr }} style={{ maxWidth: 220 }} />
            <p className="small">{s("totp_key")}: <code style={{ wordBreak: "break-all" }}>{key.match(/.{1,4}/g)?.join(" ")}</code></p>
            <label htmlFor="code">{s("code")}</label>
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
            <button className="btn" type="submit">{s("confirm")}</button>
          </form>
        ) : (
          <form action={startTotp}><button className="btn" type="submit">{s("continue")}</button></form>
        )}
      </section>
      {(me.must_change_password || (me.role === "admin" && !me.totp_secret)) ? (
        <form action={signOut}><button className="btn secondary small" type="submit">{s("sign_out")}</button></form>
      ) : null}
    </div>
  );
}
