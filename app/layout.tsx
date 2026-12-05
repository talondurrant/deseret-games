import type { Metadata, Viewport } from "next";
import "./globals.css";
import { poynterDisplay, poynterText, sourceSans } from "./fonts";
import AppProviders from "@/components/providers/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "Deseret News Games",
    template: "%s — Deseret News Games",
  },
  description: "Daily puzzles from the Deseret News. New every morning.",
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
};

export const viewport: Viewport = {
  themeColor: "#1e1e1e",
  // The tab bar sits against the bottom edge and pads for the safe area itself.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poynterDisplay.variable} ${poynterText.variable} ${sourceSans.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
