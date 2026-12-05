"use client";

import { useAds } from "@/components/providers/AppProviders";

/**
 * Every ad slot in the product. One component so the handoff's rules hold
 * everywhere by construction: labeled, static, never overlapping the game
 * canvas, and gone entirely when ads are off.
 *
 * Unfilled/dev slots use the placeholder styling from the handoff — gray-1
 * fill, hairline border, centered size caption.
 */
export default function AdSlot({
  width,
  height,
  note,
  fullWidth = false,
  className = "",
}: {
  width: number;
  height: number;
  /** The placement, appended to the size caption: "300 × 250 · in-feed". */
  note?: string;
  /** Let the box fill its column instead of pinning to the creative's width. */
  fullWidth?: boolean;
  className?: string;
}) {
  const { showAds } = useAds();
  if (!showAds) return null;

  return (
    <div className={`ad-slot ${className}`}>
      <div
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 9,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "var(--color-mute)",
          marginBottom: 6,
        }}
      >
        Advertisement
      </div>
      <div
        className="flex items-center justify-center bg-tint"
        style={{
          border: "1px solid rgba(0,0,0,.1)",
          width: fullWidth ? "100%" : width,
          maxWidth: "100%",
          height,
          fontFamily: "var(--font-ui)",
          fontWeight: 400,
          fontSize: 11,
          color: "var(--color-faint)",
        }}
      >
        {width} × {height}
        {note ? ` · ${note}` : ""}
      </div>
    </div>
  );
}
