import { ART } from "@/games/art";
import { TONES, type ArtTone } from "@/games/shared/art/palette";
import { COVER } from "@/games/shared/art/scene";
import { ArtPlaceholder, Swatch } from "./Placeholder";

/**
 * A game's cover art, centred in its box at the largest size that fits. The
 * art is a 7 × 3 slice of the board; any space left over is the tone's ground
 * (or, for a tone without one, the fill of whatever the art sits on), so a box
 * of another shape never crops it. `tone` matches that fill.
 */
export function GameCover({
  gameId,
  height,
  tone = "paper",
  className = "",
}: {
  gameId: string;
  height: number;
  tone?: ArtTone;
  className?: string;
}) {
  const art = ART[gameId];
  if (!art) return <ArtPlaceholder width={350} height={height} label="Game art placeholder" className={className} />;
  const t = TONES[tone];
  // Room around the slice so the frame stroke and the bee aren't clipped.
  const pad = 16;
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${COVER.w + pad * 2} ${COVER.h + pad * 2}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      className={`block w-full ${className}`}
      style={{ height, background: t.ground === "none" ? undefined : t.ground }}
    >
      <art.Cover tone={t} />
    </svg>
  );
}

/** A game's mark: its emblem on one tile. Stands in for an app icon. */
export function GameMark({
  gameId,
  size,
  tone = "paper",
  className = "",
}: {
  gameId: string;
  size: number;
  tone?: ArtTone;
  className?: string;
}) {
  const art = ART[gameId];
  if (!art) return <Swatch size={size} className={className} />;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className={`block shrink-0 ${className}`}>
      <art.Mark tone={TONES[tone]} />
    </svg>
  );
}
