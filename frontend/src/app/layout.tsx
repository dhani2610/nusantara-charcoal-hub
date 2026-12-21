import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { API_BASE, DEFAULT_SETTINGS, resolveMediaUrl, SiteSettings } from "@/lib/api";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WhatsAppOverlay } from "@/components/WhatsAppOverlay";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_BASE}/api/settings`, {
      cache: "no-store",
    });
    if (!res.ok) return DEFAULT_SETTINGS;
    return await res.json();
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await fetchSiteSettings();
  const baseUrl = s.seo_canonical_url || "http://localhost:3000";
  const ogImage = s.seo_og_image ? resolveMediaUrl(s.seo_og_image) : undefined;
  const keywords = (s.seo_meta_keywords || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  return {
    metadataBase: new URL(baseUrl.startsWith("http") ? baseUrl : "http://localhost:3000"),
    title: {
      default: s.seo_meta_title || s.site_name,
      template: `%s | ${s.site_name}`,
    },
    description: s.seo_meta_description,
    keywords,
    manifest: "/manifest.json",
    robots: {
      index: s.seo_robots_index,
      follow: s.seo_robots_index,
      googleBot: {
        index: s.seo_robots_index,
        follow: s.seo_robots_index,
      },
    },
    alternates: {
      canonical: baseUrl,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: baseUrl,
      siteName: s.site_name,
      title: s.seo_meta_title || s.site_name,
      description: s.seo_meta_description,
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: s.site_name }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: s.seo_meta_title || s.site_name,
      description: s.seo_meta_description,
      images: ogImage ? [ogImage] : [],
    },
    verification: s.seo_google_verification
      ? { google: s.seo_google_verification }
      : undefined,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const s = await fetchSiteSettings();
  return {
    themeColor: s.theme_primary_color || "#059669",
    width: "device-width",
    initialScale: 1,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialSettings = await fetchSiteSettings();
  const baseUrl = initialSettings.seo_canonical_url || "http://localhost:3000";

  // JSON-LD Structured Data for Google SEO Rich Results
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: initialSettings.site_name,
    description: initialSettings.seo_meta_description,
    url: baseUrl,
    logo: initialSettings.logo_url ? resolveMediaUrl(initialSettings.logo_url) : undefined,
    email: initialSettings.contact_email,
    telephone: initialSettings.whatsapp_number,
    address: {
      "@type": "PostalAddress",
      streetAddress: initialSettings.contact_address,
      addressRegion: "Maluku Utara",
      addressCountry: "ID",
    },
    sameAs: [
      initialSettings.social_instagram,
      initialSettings.social_facebook,
      initialSettings.social_linkedin,
      initialSettings.social_youtube,
      initialSettings.social_tiktok,
    ].filter(Boolean),
  };

  return (
    <html lang="id">
      <head>
        <style>{`:root { --brand-primary: ${initialSettings.theme_primary_color}; --brand-secondary: ${initialSettings.theme_secondary_color}; --brand-accent: ${initialSettings.theme_accent_color}; }`}</style>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-white text-slate-900`}
      >
        <AppProvider initialSettings={initialSettings}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppOverlay />
        </AppProvider>
      </body>
    </html>
  );
}
