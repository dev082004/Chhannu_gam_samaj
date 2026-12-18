// Bindings from wrangler.jsonc. Regenerate with `npm run cf-typegen` after changing it.
interface CloudflareEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  VERIFY_PROVIDER: string;
  SITE_NAME: string;
  SESSION_SECRET: string;
}
