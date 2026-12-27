import type { Metadata, Viewport } from "next";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: "TagRight UK — Charity Shop Pricer & Barcode Studio",
  description:
    "Mobile-first PWA for UK charity shop volunteers to photograph donated items, get AI-powered UK RRP & charity price estimates, and print scannable barcode tags.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TagRight UK",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0F4C5C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB">
      <body className="antialiased bg-[#F7F5F0] text-[#102A43]">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
