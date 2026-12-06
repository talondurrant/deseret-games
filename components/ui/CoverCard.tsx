import Image from "next/image";
import { GameCover } from "./GameArt";
import { SolvedStamp } from "./Solved";
import Link from "next/link";
import { resolveKicker, type CoverFill, type GameConfig } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The cover card: one card, four slots — kicker, title, rule of play,
 * full-width CTA. Only the fill rotates, and only through the five brand
 * values. Fills are assigned per game in the registry, which is what keeps the
 * rule "never more than one yellow and one black card on screen" true without
 * anything having to check at render time.
 */

interface FillStyle {
  bg: string;
  border?: string;
  title: string;
  kicker: string;
  deck: string;
  cta: "primary" | "outline" | "accent";
  watermark?: boolean;
  ruleUnderTitle?: boolean;
  photo?: boolean;
}

const FILLS: Record<CoverFill, FillStyle> = {
  // Yellow is reserved for the day's headline game, and only it.
  accent: {
    bg: "var(--color-accent)",
    title: "var(--color-true)",
    kicker: "var(--color-true)",
    deck: "var(--color-true)",
    cta: "primary",
    watermark: true,
  },
  paper: {
    bg: "var(--color-paper)",
    border: "1px solid rgba(0,0,0,.16)",
    title: "var(--color-true)",
    kicker: "var(--color-true)",
    deck: "var(--color-ink-2)",
    cta: "primary",
    ruleUnderTitle: true,
  },
  tint: {
    bg: "var(--color-tint)",
    title: "var(--color-true)",
    kicker: "var(--color-true)",
    deck: "var(--color-ink-2)",
    cta: "outline",
  },
  ink: {
    bg: "var(--color-ink)",
    title: "var(--color-paper)",
    kicker: "var(--color-accent)",
    deck: "rgba(255,255,255,.72)",
    cta: "accent",
  },
  photo: {
    bg: "var(--color-paper)",
    border: "1px solid rgba(0,0,0,.16)",
    title: "var(--color-true)",
    kicker: "var(--color-true)",
    deck: "var(--color-ink-2)",
    cta: "primary",
    photo: true,
  },
};

export default function CoverCard({
  config,
  date,
  ctaLabel,
  meta,
  size = "card",
  solvedMs,
}: {
  config: GameConfig;
  date: PuzzleDate;
  ctaLabel: string;
  /** Sits beside the CTA on the desktop hero — "4 min average". */
  meta?: string;
  size?: "card" | "hero";
  /** Set once today's puzzle is solved: stamps the art and quiets the CTA. */
  solvedMs?: number | null;
}) {
  const solved = solvedMs !== undefined;
  const fill = FILLS[config.fill];
  const hero = size === "hero";
  // The hero and the photo card carry the game's cover art above the type;
  // a photo card's title drops to 28px to make room for it.
  const art = hero || fill.photo;
  const titleSize = hero ? 44 : fill.photo ? 28 : 32;
  const artTone = config.fill === "accent" ? "accent" : config.fill === "ink" ? "ink" : "paper";

  return (
    <div
      className="relative flex flex-col overflow-hidden"
      style={{
        background: fill.bg,
        border: fill.border,
        minHeight: hero ? 300 : 268,
      }}
    >
      {fill.watermark && !art && (
        <Image
          src="/brand/beehive-black.png"
          alt=""
          aria-hidden
          width={hero ? 210 : 160}
          height={hero ? 210 : 160}
          className="pointer-events-none absolute"
          style={{
            opacity: 0.09,
            right: hero ? -24 : -18,
            bottom: hero ? -44 : -34,
            width: hero ? 210 : 160,
            height: "auto",
          }}
        />
      )}

      {art && (
        <div className="relative">
          <GameCover
            gameId={config.id}
            tone={artTone}
            height={hero ? 200 : 112}
            className={artTone === "paper" ? "hair-b" : undefined}
          />
          {solved && <SolvedStamp ms={solvedMs} />}
        </div>
      )}

      <div
        className="relative flex flex-1 flex-col"
        style={{ padding: hero ? "26px 24px 24px" : "22px 20px 20px" }}
      >
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 9.5,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: fill.kicker,
          }}
        >
          {resolveKicker(config, date)}
        </div>

        <h2
          className="display"
          style={{
            marginTop: 10,
            fontSize: titleSize,
            lineHeight: hero ? 0.95 : 0.98,
            letterSpacing: "-0.02em",
            color: fill.title,
          }}
        >
          {config.title}
        </h2>

        {fill.ruleUnderTitle && (
          <div style={{ borderTop: "2px solid var(--color-ink)", marginTop: 14 }} />
        )}

        <p
          className="deck"
          style={{
            marginTop: 12,
            fontSize: hero ? 16 : 14,
            lineHeight: hero ? 1.45 : 1.4,
            color: fill.deck,
            maxWidth: hero ? 300 : undefined,
          }}
        >
          {config.rule}
        </p>

        <div
          className={`mt-auto flex items-center ${hero ? "gap-5" : ""}`}
          style={{ paddingTop: 22 }}
        >
          <Link
            href={`/games/${config.id}`}
            className={`btn btn-${solved && fill.cta === "primary" ? "outline" : fill.cta}`}
            style={{
              height: hero ? 50 : 48,
              padding: hero ? "0 30px" : undefined,
              flex: hero ? "0 0 auto" : 1,
            }}
          >
            {ctaLabel}
          </Link>
          {hero && meta && (
            <span
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: 13,
                color: fill.deck,
              }}
            >
              {meta}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
