import { test } from "node:test";
import assert from "node:assert/strict";
import { str, int, oneOf, isFamilyCode, isMemberCode, isUuid, date, readMember, readPrevCode, readNewFamilyCode } from "../src/lib/validate";
import { normalizeIndianMobile, maskPhone } from "../src/lib/format";

test("str strips control and direction characters and trims to length", () => {
  assert.equal(str("a\u0000b\u202Ec  "), "abc");
  assert.equal(str("line1\nline2"), "line1\nline2");
  assert.equal(str("x".repeat(500), 10).length, 10);
  assert.equal(str(42), "");
});

test("int accepts only plain digits in range", () => {
  assert.equal(int("12", 1, 99), 12);
  assert.equal(int("0", 1, 99), undefined);
  assert.equal(int("1 OR 1=1", 1, 99), undefined);
  assert.equal(int("-5", -10, 10), undefined);
  assert.equal(int("1e3", 1, 9999), undefined);
});

test("oneOf allows only listed values", () => {
  assert.equal(oneOf("a", ["a", "b"] as const), "a");
  assert.equal(oneOf("c", ["a", "b"] as const), undefined);
  assert.equal(oneOf("__proto__", { a: 1 }), undefined);
});

test("ID formats: 5-digit family, 7-digit member", () => {
  assert.equal(isFamilyCode("01001"), true);
  assert.equal(isFamilyCode("1001"), false);
  assert.equal(isMemberCode("0100101"), true);
  assert.equal(isMemberCode("010010"), false);
  assert.equal(isUuid("9cd631fa-144a-443e-88a9-0a4dff22d756"), true);
  assert.equal(isUuid("9cd631fa"), false);
});

test("dates must be real", () => {
  assert.equal(date("2024-02-29"), "2024-02-29");
  assert.equal(date("2023-02-29"), null);
  assert.equal(date("1800-01-01"), null);
});

test("Indian mobiles are normalised to +91 and masked", () => {
  assert.equal(normalizeIndianMobile("98765 43210"), "+919876543210");
  assert.equal(normalizeIndianMobile("+91-9876543210"), "+919876543210");
  assert.equal(normalizeIndianMobile("12345"), null);
  assert.ok(!maskPhone("+919876543210").includes("98765"));
});

test("readMember needs a name and a relation, drops unknown values", () => {
  const fd = new FormData();
  fd.set("full_name_gu", "રમેશ પટેલ");
  fd.set("relation_to_head", "son");
  fd.set("blood_group", "Z+");
  fd.set("gender", "robot");
  const { value, errors } = readMember(fd);
  assert.deepEqual(errors, []);
  assert.equal(value.blood_group, null);
  assert.equal(value.gender, null);
  const bad = readMember(new FormData());
  assert.ok(bad.errors.includes("full_name_gu") && bad.errors.includes("relation_to_head"));
});

test("old member number and new family number are optional but must have the right digits", () => {
  const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
  assert.equal(readPrevCode(fd({}), "m_"), "");
  assert.equal(readPrevCode(fd({ m_previous_member_code: " 4500103 " }), "m_"), "4500103");
  assert.equal(readPrevCode(fd({ m_previous_member_code: "12ab" }), "m_"), null);
  assert.equal(readPrevCode(fd({ m_previous_member_code: "45001034" }), "m_"), null);
  assert.equal(readNewFamilyCode(fd({})), "");
  assert.equal(readNewFamilyCode(fd({ new_family_code: "55001" })), "55001");
  assert.equal(readNewFamilyCode(fd({ new_family_code: "5500" })), null);
});
