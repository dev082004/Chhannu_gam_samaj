// Bindings and variables from wrangler.jsonc and secrets (wrangler secret put ...).
interface CloudflareEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  VERIFY_PROVIDER: string;
  SITE_NAME: string;
  /** Secret: signs cookies and keys the hashes of IPs and phone numbers. At least 32 random characters. */
  SESSION_SECRET: string;
  /** Cloudflare Turnstile (bot check). Public site key in vars, secret key as a secret. Both empty = off. */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Only for a test deployment: lets VERIFY_PROVIDER=dev run outside `next dev`. Never set on the live site. */
  ALLOW_DEV_VERIFY?: string;
  ALLOW_NO_TURNSTILE?: string;
}
