import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Sample pages carry a "noindex" tag (see the root layout). Crawlers must be able to open them to see it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${siteUrl()}/sitemap.xml` };
}
