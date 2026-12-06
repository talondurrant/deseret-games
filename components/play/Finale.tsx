"use client";

import { useEffect, useState } from "react";
import { GameMark } from "@/components/ui/GameArt";
import { Bee, hexPoints } from "@/games/shared/art/parts";
import { HONEY, HONEY_PALE, INK } from "@/games/shared/art/palette";
import type { GameConfig } from "@/lib/games/registry";

/**
 * The moment between the winning move and the results card. The board stays
 * mounted underneath, so its own last animation (Hive's cascade, the Dance bee
 * landing, Scout's trail pulse) plays out first; then honey bursts from the
 * centre, a bee loops across, and a card offers the results.
 */

/** Long enough for the longest board animation — a Hive cascade — to land. */
const HOLD_MS = 1300;

const BURST = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
  const dist = 150 + (i % 3) * 55;
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist,
    r: 9 + (i % 4) * 4,
    fill: i % 3 === 0 ? HONEY_PALE : HONEY,
    delay: (i % 5) * 40,
  };
});

export default function Finale({
  config,
  headline,
  detail,
  onContinue,
}: {
  config: GameConfig;
  headline: string;
  /** The result in a line: "1:24 · 6 moves, par 5". */
  detail: string;
  onContinue(): void;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(true), HOLD_MS);
    return () => window.clearTimeout(id);
  }, []);

  if (!shown) return null;

  return (
    <div className="finale absolute inset-0 z-20 flex items-center justify-center overflow-hidden">
      <style>{CSS}</style>
      <div className="finale-wash absolute inset-0" />

      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="-400 -300 800 600" preserveAspectRatio="xMidYMid meet" aria-hidden>
        {BURST.map((b, i) => (
          <polygon
            key={i}
            className="finale-hex"
            points={hexPoints(0, 0, b.r)}
            fill={b.fill}
            stroke={INK}
            strokeWidth={3}
            style={{ ["--dx" as string]: `${b.dx}px`, ["--dy" as string]: `${b.dy}px`, animationDelay: `${b.delay}ms` }}
          />
        ))}
        <g className="finale-bee">
          <Bee scale={1.1} />
        </g>
      </svg>

      <div
        role="dialog"
        aria-live="assertive"
        aria-label={`${config.title} solved`}
        className="finale-card relative bg-paper text-center"
        style={{ border: "1px solid var(--hair-14)", boxShadow: "var(--shadow-3)", padding: "26px 30px 24px", width: "min(320px, calc(100% - 40px))" }}
      >
        <GameMark gameId={config.id} size={64} className="finale-mark mx-auto" />
        <div className="eyebrow mt-4" style={{ color: "var(--color-ink-2)" }}>
          {config.title} · Solved
        </div>
        <h2 className="display dot" style={{ marginTop: 6, fontSize: 30, lineHeight: 1.05 }}>
          {headline}
        </h2>
        <p style={{ marginTop: 8, fontFamily: "var(--font-ui)", fontSize: 14, color: "var(--color-ink-2)", fontVariantNumeric: "tabular-nums" }}>
          {detail}
        </p>
        <button type="button" autoFocus onClick={onContinue} className="btn btn-primary mt-5 w-full" style={{ height: 48 }}>
          See results
        </button>
      </div>
    </div>
  );
}

const CSS = `
.finale-wash { background: rgba(255,255,255,.78); animation: finale-fade 320ms var(--ease) both; }
.finale-card { animation: finale-rise 420ms cubic-bezier(.2,1.3,.4,1) 120ms both; }
.finale-mark { animation: finale-pop 520ms cubic-bezier(.2,1.6,.4,1) 340ms both; }
.finale-hex { opacity: 0; animation: finale-burst 1100ms cubic-bezier(.1,.7,.3,1) both; }
.finale-bee { animation: finale-fly 2200ms ease-in-out 200ms both; }
@keyframes finale-fade { from { opacity: 0; } }
@keyframes finale-rise { from { opacity: 0; transform: translateY(18px) scale(.96); } }
@keyframes finale-pop { from { transform: scale(.4) rotate(-12deg); } }
@keyframes finale-burst {
  0% { opacity: 1; transform: translate(0,0) scale(.3) rotate(0deg); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1) rotate(90deg); }
}
@keyframes finale-fly {
  0% { opacity: 0; transform: translate(-460px, 120px) rotate(-20deg); }
  10% { opacity: 1; }
  45% { transform: translate(-60px, -210px) rotate(8deg); }
  75% { transform: translate(250px, -150px) rotate(18deg); }
  90% { opacity: 1; }
  100% { opacity: 0; transform: translate(470px, -260px) rotate(-10deg); }
}
@media (prefers-reduced-motion: reduce) {
  .finale-wash, .finale-card, .finale-mark { animation-duration: 1ms; animation-delay: 0ms; }
  .finale-hex, .finale-bee { display: none; }
}
`;
