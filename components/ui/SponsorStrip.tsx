"use client";

import { SPONSOR_STRIP } from "@/lib/games/seed";
import { useAds } from "@/components/providers/AppProviders";

/**
 * The highest-value slot in the inventory: one advertiser attached to a week of
 * puzzles, rendered as an editorial strip rather than a banner. It still hides
 * with every other slot when ads are off.
 */
export default function SponsorStrip() {
  const { showAds } = useAds();
  if (!showAds) return null;

  return (
    <div className="ad-slot bg-ink" style={{ padding: "18px 20px 20px" }}>
      <div
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 9,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "var(--color-accent)",
        }}
      >
        {SPONSOR_STRIP.label}
      </div>
      <h3
        className="display"
        style={{
          marginTop: 8,
          fontSize: 22,
          lineHeight: 1.15,
          color: "var(--color-paper)",
        }}
      >
        {SPONSOR_STRIP.hed}
      </h3>
      <p
        className="deck"
        style={{ marginTop: 8, fontSize: 13.5, color: "rgba(255,255,255,.72)" }}
      >
        {SPONSOR_STRIP.deck}
      </p>
      <div
        className="mt-4 flex items-center justify-center"
        style={{
          height: 84,
          border: "1px dashed rgba(255,255,255,.32)",
          fontFamily: "var(--font-ui)",
          fontSize: 11,
          color: "rgba(255,255,255,.6)",
        }}
      >
        Logo lockup placeholder
      </div>
    </div>
  );
}
