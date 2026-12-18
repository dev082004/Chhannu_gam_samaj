import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, signPayload, verifyPayload, safeEqual, verifyTotpStep, newTotpSecret } from "../src/lib/crypto";

test("passwords: right one passes, wrong one fails, format is pbkdf2$100000$salt$hash", async () => {
  const h = await hashPassword("a long enough password");
  assert.match(h, /^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.equal(await verifyPassword("a long enough password", h), true);
  assert.equal(await verifyPassword("a long enough passworD", h), false);
  assert.equal(await verifyPassword("x", "garbage"), false);
});

test("passwords: a stored hash with a huge iteration count is capped, not run", async () => {
  const h = await hashPassword("pw-123456789012");
  const huge = h.replace("$100000$", "$999999999$");
  const t = Date.now();
  await verifyPassword("pw-123456789012", huge);
  assert.ok(Date.now() - t < 5000);
});

test("signed payloads: tampering and expiry are refused", async () => {
  const key = "k".repeat(40);
  const tok = await signPayload(key, { a: 1, exp: Date.now() + 60000 });
  assert.deepEqual((await verifyPayload<{ a: number }>(key, tok))?.a, 1);
  const [body, sig] = tok.split(".");
  assert.equal(await verifyPayload(key, `${body}x.${sig}`), null);
  assert.equal(await verifyPayload("other".repeat(10), tok), null);
  assert.equal(await verifyPayload(key, await signPayload(key, { exp: Date.now() - 1 })), null);
  assert.equal(await verifyPayload(key, undefined), null);
});

test("safeEqual", () => {
  assert.equal(safeEqual("abc", "abc"), true);
  assert.equal(safeEqual("abc", "abd"), false);
  assert.equal(safeEqual("abc", "abcd"), false);
});

test("TOTP: wrong format and wrong code are refused", async () => {
  const s = newTotpSecret();
  assert.match(s, /^[A-Z2-7]{32}$/);
  assert.equal(await verifyTotpStep(s, "12345"), null);
  assert.equal(await verifyTotpStep(s, "abcdef"), null);
});
