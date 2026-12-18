#!/usr/bin/env node
/**
 * Creates the first admin (or any staff member) straight in D1. Later staff are added from /staff/people.
 *
 *   npm run staff:create -- --email you@example.com --name "Your Name"            (local database)
 *   npm run staff:create -- --email you@example.com --name "Your Name" --remote   (live database)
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

if (!/^[^\s@'"]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,}$/.test(email)) fail("Give a valid --email.");
if (!name || name.length > 80 || /['"\\;]/.test(name)) fail("Give --name (no quotes or semicolons, up to 80 characters).");
if (!["admin", "executive"].includes(role)) fail("--role must be admin or executive.");

// 18 random characters from an alphabet without look-alikes (no 0/O, 1/l/I).
const ALPHA = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const password = [...randomBytes(18)].map((b) => ALPHA[b % ALPHA.length]).join("");
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, 100000, 32, "sha256");
const stored = `pbkdf2$100000$${salt.toString("hex")}$${hash.toString("hex")}`;

const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const sql = `INSERT INTO staff (id, email, display_name, role, password_hash, must_change_password, can_manage_admins)
VALUES (${q(randomUUID())}, ${q(email)}, ${q(name)}, ${q(role)}, ${q(stored)}, 1, ${role === "admin" ? 1 : 0});
INSERT INTO audit_log (actor_type, actor_name, action, entity) VALUES ('system', 'create-staff script', 'staff_created', 'staff');
`;

const dir = mkdtempSync(join(tmpdir(), "cgs-staff-"));
const file = join(dir, "staff.sql");
writeFileSync(file, sql, { mode: 0o600 });
const res = spawnSync("npx", ["wrangler", "d1", "execute", "cgs-db", remote ? "--remote" : "--local", `--file=${file}`], {
  stdio: ["inherit", "pipe", "inherit"], encoding: "utf8", env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
});
rmSync(dir, { recursive: true, force: true });
if (res.status !== 0) fail(res.stdout?.includes("UNIQUE") ? "That email already exists." : "wrangler could not write to the database.");

console.log(`\nCreated ${role} ${email} in the ${remote ? "live" : "local"} database.`);
console.log(`Temporary password (shown once): ${password}`);
console.log("Sign in at /staff/login, set a new password, then turn on the authenticator app.\n");

function fail(msg) { console.error(msg); process.exit(1); }
