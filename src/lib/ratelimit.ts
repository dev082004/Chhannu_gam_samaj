import { run, first } from "./db";

/**
 * Fixed-window counter in D1. Returns true when the action is allowed.
 * bucket: e.g. "search:<iphash>"; limit: max actions per window; windowSec: window length.
 */
export async function allow(bucket: string, limit: number, windowSec: number): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000).toISOString();
  await run(
    `INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(bucket, window_start) DO UPDATE SET count = count + 1`,
    bucket,
    windowStart,
  );
  const row = await first<{ count: number }>(
    "SELECT count FROM rate_limits WHERE bucket = ? AND window_start = ?",
    bucket,
    windowStart,
  );
  // Old windows are cleaned up now and then.
  if (Math.random() < 0.02) {
    await run("DELETE FROM rate_limits WHERE window_start < ?", new Date(Date.now() - 2 * 86400000).toISOString());
  }
  return (row?.count ?? 0) <= limit;
}
