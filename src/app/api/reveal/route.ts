import { NextResponse } from "next/server";
import { contactFor } from "@/lib/queries";
import { allow } from "@/lib/ratelimit";
import { ipHash } from "@/lib/request-info";
import { passBotCheck } from "@/lib/turnstile";
import { sameOrigin } from "@/lib/origin";
import { isUuid } from "@/lib/validate";
import { run } from "@/lib/db";

// Limits that make copying the whole directory slow and visible (docs/08, NFR-13).
const PER_IP_HOUR = 10;
const PER_IP_DAY = 30;
const PER_MEMBER_DAY = 20;

export async function POST(req: Request) {
  const noStore = { "cache-control": "no-store" };
  if (!(await sameOrigin())) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  let body: { member?: unknown; kind?: unknown; token?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad" }, { status: 400, headers: noStore });
  }
  const member = typeof body.member === "string" ? body.member : "";
  const kind = body.kind === "blood" || body.kind === "matrimony" ? body.kind : null;
  if (!isUuid(member) || !kind) return NextResponse.json({ error: "bad" }, { status: 400, headers: noStore });

  if (!(await passBotCheck(typeof body.token === "string" ? body.token : null))) {
    return NextResponse.json({ error: "bot" }, { status: 403, headers: noStore });
  }
  const ip = await ipHash();
  const ok =
    (await allow(`reveal:h:${ip}`, PER_IP_HOUR, 3600)) &&
    (await allow(`reveal:d:${ip}`, PER_IP_DAY, 86400)) &&
    (await allow(`reveal:m:${member}`, PER_MEMBER_DAY, 86400));
  if (!ok) return NextResponse.json({ error: "limit" }, { status: 429, headers: noStore });

  const phone = await contactFor(member, kind);
  await run("INSERT INTO contact_reveals (kind, member_id, ip_hash) VALUES (?, ?, ?)", kind, member, ip);
  return NextResponse.json({ phone: phone ?? null }, { headers: noStore });
}
