#!/usr/bin/env node
/**
 * Creates the first admin (or any staff member) straight in D1. Later staff are added from /staff/people.
 *
 *   npm run staff:create -- --email you@example.com --name "Your Name"            (local database)
 *   npm run staff:create -- --email you@example.com --name "Your Name" --remote   (live database)
 *   npm run staff:create -- --email you@example.com --reset [--reset-2fa] [--remote]
 *       Lost password or locked out: gives an existing account a new temporary password, unlocks it,
 *       turns it back on and signs it out everywhere. --reset-2fa also clears the authenticator app,
 *       so it is set up again at the next sign-in. Works only for someone with access to the
 *       Cloudflare account (wrangler login), which is the break-glass path when no admin can sign in.
 *
 * Prints a random temporary password once. The person must change it at first sign-in, and an
 * admin must then turn on an authenticator app before using any staff page.
 */
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const email = (get("email") ?? "").trim().toLowerCase();
const name = (get("name") ?? "").trim();
const role = get("role") ?? "admin";
const remote = args.includes("--remote");
const reset = args.includes("--reset");
const reset2fa = args.includes("--reset-2fa");

if (!/^[^\s@'"]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,}$/.test(email)) fail("Give a valid --email.");
if (!reset && (!name || name.length > 80 || /['"\\;]/.test(name))) fail("Give --name (no quotes or semicolons, up to 80 characters).");
if (reset2fa && !reset) fail("--reset-2fa goes with --reset.");
if (!["admin", "executive"].includes(role)) fail("--role must be admin or executive.");

// 18 random characters from an alphabet without look-alikes (no 0/O, 1/l/I).
const ALPHA = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const password = [...randomBytes(18)].map((b) => ALPHA[b % ALPHA.length]).join("");
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, 100000, 32, "sha256");
const stored = `pbkdf2$100000$${salt.toString("hex")}$${hash.toString("hex")}`;

const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const sql = reset ? `UPDATE staff SET password_hash = ${q(stored)}, must_change_password = 1, failed_logins = 0, locked_until = NULL, active = 1${reset2fa ? ", totp_secret = NULL, totp_last_step = 0" : ""} WHERE email = ${q(email)};
DELETE FROM sessions WHERE staff_id IN (SELECT id FROM staff WHERE email = ${q(email)});
INSERT INTO audit_log (actor_type, actor_name, action, entity) VALUES ('system', 'create-staff script', ${reset2fa ? "'staff_totp_reset'" : "'staff_password_reset'"}, 'staff');
` : `INSERT INTO staff (id, email, display_name, role, password_hash, must_change_password, can_manage_admins)
VALUES (${q(randomUUID())}, ${q(email)}, ${q(name)}, ${q(role)}, ${q(stored)}, 1, ${role === "admin" ? 1 : 0});
INSERT INTO audit_log (actor_type, actor_name, action, entity) VALUES ('system', 'create-staff script', 'staff_created', 'staff');
`;

const where = remote ? "--remote" : "--local";
const wrangler = (extra) => spawnSync("npx", ["wrangler", "d1", "execute", "cgs-db", where, "--json", ...extra], {
  stdio: ["inherit", "pipe", "inherit"], encoding: "utf8", env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
});

if (reset) {
  // Check first that the account exists, so a typo does not look like a successful reset.
  const check = wrangler([`--command=SELECT COUNT(*) AS n FROM staff WHERE email = ${q(email)}`]);
  let n = -1;
  try { n = Number(JSON.parse(check.stdout)[0]?.results?.[0]?.n ?? -1); } catch { /* handled below */ }
  if (check.status !== 0 || n < 0) fail("wrangler could not read the database.");
  if (n === 0) fail(`No staff account has the email ${email}. Check the spelling, or create it without --reset.`);
}

const dir = mkdtempSync(join(tmpdir(), "cgs-staff-"));
const file = join(dir, "staff.sql");
writeFileSync(file, sql, { mode: 0o600 });
const res = wrangler([`--file=${file}`]);
rmSync(dir, { recursive: true, force: true });
if (res.status !== 0) fail(res.stdout?.includes("UNIQUE") ? "That email already exists. To give it a new password, add --reset." : "wrangler could not write to the database.");

console.log(reset ? `\nReset ${email} in the ${remote ? "live" : "local"} database${reset2fa ? " (authenticator cleared)" : ""}.` : `\nCreated ${role} ${email} in the ${remote ? "live" : "local"} database.`);
console.log(`Temporary password (shown once): ${password}`);
console.log("Sign in at /staff/login, set a new password, then turn on the authenticator app.\n");

function fail(msg) { console.error(msg); process.exit(1); }
