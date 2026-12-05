import Link from "next/link";
import { resolveKicker, type CoverFill, type GameConfig } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The collapsed cover card — a 96pt strip carrying the same four slots for the
 * games that are not today's featured puzzle. Meant to be stacked inside a
 * `.hairgrid` so the 1px gaps read as rules.
 */

const STRIP: Record<CoverFill, { bg: string; title: string; kicker: string; cta: string }> =
  {
    accent: {
      bg: "var(--color-accent)",
      title: "var(--color-true)",
      kicker: "var(--color-true)",
      cta: "btn-primary",
    },
    paper: {
      bg: "var(--color-paper)",
      title: "var(--color-true)",
      kicker: "var(--color-true)",
      cta: "btn-primary",
    },
    tint: {
      bg: "var(--color-tint)",
      title: "var(--color-true)",
      kicker: "var(--color-true)",
      cta: "btn-outline",
    },
    ink: {
      bg: "var(--color-ink)",
      title: "var(--color-paper)",
      kicker: "var(--color-accent)",
      cta: "btn-accent",
    },
    photo: {
      bg: "var(--color-paper)",
      title: "var(--color-true)",
      kicker: "var(--color-true)",
      cta: "btn-primary",
    },
  };

export default function CoverStrip({
  config,
  date,
  ctaLabel,
}: {
  config: GameConfig;
  date: PuzzleDate;
  ctaLabel: string;
}) {
  const style = STRIP[config.fill];

  return (
    <div
      className="flex items-center justify-between gap-4 px-5"
      style={{ background: style.bg, height: 96 }}
    >
      <div className="min-w-0">
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 9,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: style.kicker,
          }}
        >
          {resolveKicker(config, date, "strip")}
        </div>
        <div
          className="display truncate"
          style={{
            marginTop: 6,
            fontSize: 18,
            lineHeight: 1.1,
            color: style.title,
          }}
        >
          {config.title}
        </div>
      </div>
      <Link
        href={`/games/${config.id}`}
        className={`btn ${style.cta} shrink-0`}
        style={{ height: 40, padding: "0 18px", fontSize: 13 }}
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
