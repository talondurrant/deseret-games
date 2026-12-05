import localFont from "next/font/local";
import { Source_Sans_3 } from "next/font/google";

/**
 * Poynter Old Style is the Deseret News editorial face and ships with the
 * design system as woff2 — self-hosted through next/font/local so there is no
 * layout shift on the headline type.
 */
export const poynterDisplay = localFont({
  src: "./fonts/PoynterDisplayBold.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-poynter-display",
});

export const poynterText = localFont({
  src: [
    { path: "./fonts/PoynterTextRegular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/PoynterTextItalic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/PoynterTextBold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poynter-text",
});

/** Source Sans 3 carries every piece of UI type: nav, buttons, eyebrows, meta. */
export const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
  display: "swap",
  variable: "--font-source-sans",
});
