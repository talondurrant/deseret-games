import Image from "next/image";
import { Tile } from "@/games/shared/art/parts";
import { HONEY, INK, TILE } from "@/games/shared/art/palette";

/**
 * Drawn stand-ins for story photos in "Read next", in the games' tile style
 * so the results page reads as one piece. Swap for real thumbnails when the
 * stories are real.
 */
export default function StoryThumb({
  kind,
  width,
  height,
}: {
  kind: "letters" | "beehive";
  width: number;
  height: number;
}) {
  if (kind === "beehive") {
    return (
      <div
        className="flex shrink-0 items-center justify-center bg-accent"
        style={{ width, height }}
        aria-hidden
      >
        <Image src="/brand/beehive-black.png" alt="" width={34} height={34} style={{ height: "auto", opacity: 0.85 }} />
      </div>
    );
  }
  // Three letter tiles, the middle one lit.
  const letters = ["U", "T", "A"];
  return (
    <svg viewBox="0 0 380 280" width={width} height={height} aria-hidden className="block shrink-0" style={{ background: TILE }}>
      {letters.map((ch, i) => {
        const x = 40 + i * 100;
        const lit = i === 1;
        return (
          <g key={i}>
            <Tile x={x} y={90} fill={lit ? HONEY : "#ffffff"} stroke={INK} strokeWidth={5} />
            <text
              x={x + 50}
              y={142}
              textAnchor="middle"
              dominantBaseline="central"
              fill={INK}
              style={{ fontFamily: "var(--font-display), Georgia, serif", fontWeight: 700, fontSize: 52 }}
            >
              {ch}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
