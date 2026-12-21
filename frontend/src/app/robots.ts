import type { MetadataRoute } from "next";
import { API_BASE, DEFAULT_SETTINGS, SiteSettings } from "@/lib/api";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let settings: SiteSettings = DEFAULT_SETTINGS;
  try {
    const res = await fetch(`${API_BASE}/api/settings`, { cache: "no-store" });
    if (res.ok) settings = await res.json();
  } catch {}

  const baseUrl = (settings.seo_canonical_url || "http://localhost:3000").replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: settings.seo_robots_index ? "/" : [],
      disallow: settings.seo_robots_index
        ? ["/admin", "/buyer", "/api"]
        : ["/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
