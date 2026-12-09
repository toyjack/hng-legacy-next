import type { MetadataRoute } from "next";

// Everything is public and read-only. The sitemap is added with step 7.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" } };
}
