import { allow } from "./ratelimit";
import { ipHash } from "./request-info";

/**
 * Per-visitor limit on directory, matrimony and blood pages: plenty for a person, too few for
 * a bot copying the directory page by page. Returns false when the visitor should slow down.
 */
export async function directoryAllowed(): Promise<boolean> {
  const ip = await ipHash();
  return (await allow(`dir:m:${ip}`, 60, 600)) && (await allow(`dir:d:${ip}`, 400, 86400));
}
