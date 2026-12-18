import type { MetadataRoute } from "next";

/** Member, blood, request and staff pages are not for search engines or AI crawlers. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/members", "/blood", "/request", "/staff", "/api"] }],
  };
}
