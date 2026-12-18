import { NextResponse } from "next/server";
import { audit, getStaff } from "@/lib/auth";
import { all } from "@/lib/db";

/** CSV of the history for admins (ADM-10). The export itself is recorded. */
export async function GET(req: Request) {
  const me = await getStaff();
  if (!me || me.role !== "admin" || !me.totp_secret || me.must_change_password) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const entity = (url.searchParams.get("entity") ?? "").replace(/[^a-z_]/g, "").slice(0, 40);
  const action = (url.searchParams.get("action") ?? "").replace(/[^a-z_]/g, "").slice(0, 40);
  const where: string[] = [];
  const params: string[] = [];
  if (entity) { where.push("entity = ?"); params.push(entity); }
  if (action) { where.push("action = ?"); params.push(action); }
  const rows = await all<Record<string, string | number | null>>(
    `SELECT id, at, actor_type, actor_name, action, entity, entity_id, change_request_id, before, after FROM audit_log
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY id DESC LIMIT 20000`, ...params);
  await audit({ actor: me, action: "audit_exported", entity: "audit_log", after: { entity, action, rows: rows.length } });
  const cols = ["id", "at", "actor_type", "actor_name", "action", "entity", "entity_id", "change_request_id", "before", "after"];
  // Cells starting with = + - @ are prefixed so a spreadsheet never runs them as formulas.
  const cell = (v: unknown) => {
    let t = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return `"${t.replaceAll('"', '""')}"`;
  };
  const csv = "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="history-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
