import type { MetadataRoute } from "next";
import { API_BASE, DEFAULT_SETTINGS, Product, SiteSettings } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let settings: SiteSettings = DEFAULT_SETTINGS;
  let products: Product[] = [];

  try {
    const [sRes, pRes] = await Promise.all([
      fetch(`${API_BASE}/api/settings`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/products`, { cache: "no-store" }),
    ]);
    if (sRes.ok) settings = await sRes.json();
    if (pRes.ok) products = await pRes.json();
  } catch {}

  const baseUrl = (settings.seo_canonical_url || "http://localhost:3000").replace(/\/$/, "");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/catalog`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/auctions`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.85 },
    { url: `${baseUrl}/rfq`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/regions`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.75 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/catalog/${p.slug}`,
    lastModified: p.created_at ? new Date(p.created_at) : new Date(),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [...staticRoutes, ...productRoutes];
}
