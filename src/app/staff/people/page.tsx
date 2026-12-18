import { cookies } from "next/headers";
import { requireStaff, villageScope, type Staff } from "@/lib/auth";
import { all } from "@/lib/db";
import { verifyPayload } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { getLang } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { activeVillages } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { villageNamer, type SP } from "@/lib/view";
import { param } from "@/lib/validate";
import { addStaff, resetPassword, resetTotp, setActive, updateStaff } from "../people-actions";

export default async function People({ searchParams }: { searchParams: SP }) {
  const me = await requireStaff({ role: "admin" });
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const e = param(sp.e);
  const ok = param(sp.ok);
  const flash = ok === "1" ? await verifyPayload<{ email: string; pw: string }>((await getEnv()).SESSION_SECRET, (await cookies()).get("cgs_flash")?.value) : null;
  const villages = await activeVillages();
  const vName = villageNamer(villages, lang);
  const list = await all<Staff & { last_login_at: string | null; locked_until: string | null }>(
    `SELECT id, email, display_name, role, phone, active, village_scope, can_publish_directly, can_manage_admins,
            totp_secret IS NOT NULL AS totp_secret, last_login_at, locked_until FROM staff ORDER BY active DESC, role, display_name`);

  const scopeBoxes = (selected: number[]) => (
    <details><summary>{s("scope")}</summary>
      <div className="grid grid-2" style={{ maxHeight: 240, overflow: "auto" }}>
        {villages.map((v) => <label key={v.id} className="check"><input type="checkbox" name="scope" value={v.id} defaultChecked={selected.includes(v.id)} /> {vName(v.id)}</label>)}
      </div>
    </details>
  );

  return (
    <>
      <h1>{s("staff_list")}</h1>
      {e && isSKey(e) && <div className="error" role="alert">{s(e)}</div>}
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok)}</div>}
      {flash && <div className="notice" role="status"><strong>{s("temp_password", { pw: flash.pw, email: flash.email })}</strong></div>}

      {list.map((p) => {
        const self = p.id === me.id;
        const canTouch = !self && (p.role !== "admin" || !!me.can_manage_admins);
        return (
          <section key={p.id} className="card">
            <h2 style={{ marginTop: 0 }}>{p.display_name} <span className="badge">{s(p.role === "admin" ? "role_admin" : "role_executive")}</span>
              {!p.active && <span className="badge closed">{s("inactive")}</span>} {p.totp_secret ? <span className="badge ok">{s("totp_yes")}</span> : null}</h2>
            <p className="small muted">{p.email} · {s("last_login")}: {formatDate(p.last_login_at, lang) || "—"}</p>
            {p.role === "executive" && <p className="small">{s("scope")}: {villageScope(p).map((v) => vName(v)).join(", ") || s("all")}{p.can_publish_directly ? ` · ${s("can_publish")}` : ""}</p>}
            {canTouch && (
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                {p.role === "executive" && (
                  <form action={updateStaff} className="card" style={{ width: "100%" }}>
                    <input type="hidden" name="id" value={p.id} />
                    {scopeBoxes(villageScope(p))}
                    <label className="check"><input type="checkbox" name="can_publish" defaultChecked={!!p.can_publish_directly} /> {s("can_publish")}</label>
                    <button className="btn small secondary" type="submit">{s("save")}</button>
                  </form>
                )}
                <form action={setActive}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "0" : "1"} />
                  <button className="btn small secondary" type="submit">{p.active ? s("deactivate") : s("activate")}</button></form>
                <form action={resetPassword}><input type="hidden" name="id" value={p.id} /><button className="btn small secondary" type="submit">{s("reset_password")}</button></form>
                {p.totp_secret ? <form action={resetTotp}><input type="hidden" name="id" value={p.id} /><button className="btn small secondary" type="submit">{s("reset_totp")}</button></form> : null}
              </div>
            )}
          </section>
        );
      })}

      <form action={addStaff} className="card">
        <h2>{s("add_staff")}</h2>
        <div className="grid grid-2">
          <div><label htmlFor="display_name">{s("name")} *</label><input id="display_name" name="display_name" required maxLength={80} /></div>
          <div><label htmlFor="email">{s("email")} *</label><input id="email" name="email" type="email" required maxLength={200} /></div>
          <div><label htmlFor="phone">{s("phone")}</label><input id="phone" name="phone" type="tel" maxLength={20} /></div>
          <div><label htmlFor="role">{s("role")}</label>
            <select id="role" name="role" defaultValue="executive">
              <option value="executive">{s("role_executive")}</option>
              {me.can_manage_admins ? <option value="admin">{s("role_admin")}</option> : null}
            </select></div>
        </div>
        {scopeBoxes([])}
        <label className="check"><input type="checkbox" name="can_publish" /> {s("can_publish")}</label>
        <button className="btn" type="submit">{s("add_staff")}</button>
      </form>
    </>
  );
}
