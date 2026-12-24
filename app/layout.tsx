import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = "https://john-charles-sarwi-portfolio.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "John Charles Sarwi | Software Developer in Tanzania",
    template: "%s | John Charles Sarwi",
  },
  description:
    "John Charles Sarwi is a software developer and Computer Science student based in Moshi, Kilimanjaro, Tanzania, building useful web, SaaS and AI-enabled systems.",
  applicationName: "John Charles Sarwi Portfolio",
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": "/updates.xml" },
  },
  openGraph: {
    type: "website",
    locale: "en_TZ",
    siteName: "John Charles Sarwi",
    title: "John Charles Sarwi | Software Developer in Tanzania",
    description:
      "Software development, full-stack engineering and practical digital products from Moshi, Tanzania.",
    url: siteUrl,
    images: [{ url: "/assets/og-image.jpg", width: 1200, height: 630, alt: "John Charles Sarwi — Software Developer in Moshi, Tanzania" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "John Charles Sarwi | Software Developer in Tanzania",
    description: "Building useful software, business systems and AI-enabled products.",
    images: ["/assets/og-image.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080b12",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
