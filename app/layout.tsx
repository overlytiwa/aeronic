import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aeronic | Small space. Big possibilities.",
  description: "Soil-based vertical growing towers for Nigerian homes and farms. Explore the Aeronic concept and join the waitlist. In development. Not available to buy yet.",
  metadataBase: new URL("https://aeronic.overly.cc"),
  alternates: { canonical: "https://aeronic.overly.cc" },
  openGraph: {
    url: "https://aeronic.overly.cc",
    title: "Aeronic | Small space. Big possibilities.",
    description: "Soil-based vertical growing, with Nigerian homes and farms in mind. In development. Join the waitlist.",
    type: "website",
    locale: "en_NG",
    images: [{ url: "/images/tower-backyard-1536.webp", width: 1512, height: 1040, alt: "AI-generated Aeronic planter concept. Not a finished product." }],
  },
  robots: { index: false, follow: false },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
