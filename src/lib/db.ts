import { getDB } from "./env";

type Param = string | number | null;

export async function all<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T[]> {
  const db = await getDB();
  const res = await db.prepare(sql).bind(...params).all<T>();
  return res.results ?? [];
}

export async function first<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T | null> {
  const db = await getDB();
  return (await db.prepare(sql).bind(...params).first<T>()) ?? null;
}

export async function run(sql: string, ...params: Param[]) {
  const db = await getDB();
  return db.prepare(sql).bind(...params).run();
}

/** Runs several statements in one transaction (D1 batch). */
export async function batch(stmts: { sql: string; params: Param[] }[]) {
  const db = await getDB();
  return db.batch(stmts.map((s) => db.prepare(s.sql).bind(...s.params)));
}

export const nowIso = () => new Date().toISOString();
export const uuid = () => crypto.randomUUID();
