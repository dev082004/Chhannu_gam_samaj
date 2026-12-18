import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Pages read live data from D1, so no incremental cache is configured.
export default defineCloudflareConfig({});
