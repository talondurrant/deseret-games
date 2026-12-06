"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, HelpCircle, MoreHorizontal } from "lucide-react";
import { PageLayout } from "@/components/chrome/AppShell";
import { useHelp } from "@/components/providers/AppProviders";
import { usePlay, usePlayProgress, usePlayRuntime, useElapsedMs } from "@/lib/games/playStore";
import { formatClock } from "@/lib/games/format";
import { hasSeenHowTo } from "@/lib/prefs";
import { addDays, formatShortDate, type PuzzleDate } from "@/lib/games/date";
import { MODULES, type GameConfig } from "@/lib/games/registry";
import { BOARDS } from "@/games/boards";
import ResultsCard from "./ResultsCard";
import type { NewsStory } from "@/lib/news";
import Finale from "./Finale";
import ChallengeBanner from "./ChallengeBanner";
import { challengerName, type Challenge } from "@/lib/games/challenge";

/**
 * `1a` play and `1b` desktop play. One tree for both widths: the mobile nav bar
 * and progress strip give way to a title row and the standard rail at ≥1024px.
 * No ads inside the play column — the rail is the only slot on this page.
 *
 * The board is rendered exactly once — it owns its own controls and keyboard
 * handling, so mounting it twice (once per breakpoint) would double every key.
 *
 * Results replace play in place, on the same URL, which is what the mock's
 * hub → play → results flow describes. A puzzle solved here first gets its
 * finale over the finished board; one already solved when the page opened goes
 * straight to results.
 */
export default function PlayScreen({
  config,
  date,
  today,
  isToday,
  news,
  challenge,
}: {
  config: GameConfig;
  date: PuzzleDate;
  today: PuzzleDate;
  isToday: boolean;
  news: NewsStory[];
  challenge: Challenge | null;
}) {
  const status = usePlay<unknown, unknown, string>((s) => s.status);
  const resetStore = usePlay<unknown, unknown, () => void>((s) => s.reset);
  const board = usePlay<unknown, unknown, unknown>((s) => s.board);
  const moveCount = usePlay<unknown, unknown, number>((s) => s.moves.length);
  const { puzzle, rules } = usePlayRuntime();
  const { done, total } = usePlayProgress();
  const elapsedMs = useElapsedMs();
  const { openHelp } = useHelp();

  // GameRuntime mounts this only once the saved session has loaded, so the
  // first status is the stored one: already finished means no finale.
  const finished = status === "won" || status === "lost";
  const [celebrated, setCelebrated] = useState(finished);

  // A reader opening a game they've never played gets the intro demo first —
  // but not over a puzzle they've already started on another visit. The sheet
  // marks the game seen, so this fires once per game.
  useEffect(() => {
    if (status === "unstarted" && !hasSeenHowTo(config.id)) openHelp(config.id, "intro");
  }, [config.id, status, openHelp]);
  const reset = () => {
    setCelebrated(false);
    resetStore();
  };
  const summary = useMemo(
    () =>
      status === "won"
        ? (rules.summary?.(board, puzzle, { won: true, elapsedMs, moveCount }) ?? {})
        : {},
    [rules, board, puzzle, status, elapsedMs, moveCount],
  );

  if (finished && (celebrated || status === "lost")) {
    return (
      <PageLayout>
        <ResultsCard
          config={config}
          date={date}
          today={today}
          isToday={isToday}
          news={news}
          challenge={challenge}
          onReplay={reset}
        />
      </PageLayout>
    );
  }

  const Board = BOARDS[MODULES[config.id].board];
  const progress = `${done} / ${total} ${config.progress.unit}`;

  return (
    <PageLayout>
      <section className="pb-2 lg:pb-0">
        {/* Mobile: nav bar + progress strip */}
        <div className="lg:hidden">
          <MobileNav config={config} date={date} onReset={reset} />
          <div
            className="hair-b flex items-center justify-between bg-tint"
            style={{
              padding: "10px 20px",
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 11,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
            }}
          >
            <span>{progress}</span>
            <PaceClock elapsedMs={elapsedMs} challenge={challenge} />
          </div>
        </div>

        {/* Desktop: title row */}
        <div className="rule-strong hidden items-end justify-between gap-4 pb-2 lg:flex">
          <h1 className="display dot" style={{ fontSize: 30, lineHeight: 1.05 }}>
            {config.title}
          </h1>
          <span
            className="shrink-0 pb-1"
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 11,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
            }}
          >
            {progress}
            <span style={{ color: "var(--color-accent)", padding: "0 6px" }}>•</span>
            <PaceClock elapsedMs={elapsedMs} challenge={challenge} />
          </span>
        </div>

        {challenge && status !== "won" && status !== "lost" && (
          <ChallengeBanner config={config} challenge={challenge} started={status === "playing"} />
        )}

        <div className="relative lg:pt-7">
          <Board config={config} puzzle={puzzle} />
          {finished && !celebrated && (
            <Finale
              config={config}
              headline="Well played"
              detail={[
                formatClock(elapsedMs),
                ...(summary.stats ?? []).slice(0, 2).map(({ label, value }) => `${label} ${value}`),
              ].join("  ·  ")}
              onContinue={() => setCelebrated(true)}
            />
          )}
        </div>

        <p
          className="mt-4 px-6 text-center lg:hidden"
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: 12,
            color: "var(--color-mute)",
          }}
        >
          No ads during play. The next slot appears on the results card.
        </p>

        {/* Desktop: hint row */}
        <div
          className="hair-t mt-7 hidden items-center justify-between gap-8 pt-4 lg:flex"
          style={{
            fontFamily: "var(--font-text)",
            fontSize: 13,
            color: "var(--color-ink-2)",
          }}
        >
          <button
            type="button"
            onClick={() => openHelp(config.id)}
            className="hover:text-true hover:underline"
          >
            How to play
          </button>
          <Link
            href={`/games/${config.id}/${addDays(date, -1)}`}
            className="shrink-0 hover:text-true hover:underline"
          >
            Yesterday&rsquo;s puzzle
          </Link>
        </div>
      </section>
    </PageLayout>
  );
}

/**
 * The mobile play nav bar: back out to the hub, a two-line centred title, and
 * the two icon affordances. "More" carries the actions the desktop view puts in
 * its footer hint row, so neither control is decorative.
 */
function MobileNav({
  config,
  date,
  onReset,
}: {
  config: GameConfig;
  date: PuzzleDate;
  onReset(): void;
}) {
  const { openHelp } = useHelp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="hair-b relative flex items-center bg-paper" style={{ padding: "10px 16px" }}>
      <Link href="/" aria-label="Back to games" className="text-ink">
        <ChevronLeft size={22} strokeWidth={1.7} />
      </Link>

      <div className="flex-1 text-center">
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 9.5,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "var(--color-ink-2)",
          }}
        >
          {config.title}
        </div>
        <div className="display dot" style={{ fontSize: 15, lineHeight: 1.2 }}>
          {formatShortDate(date)}
        </div>
      </div>

      <div className="flex items-center" style={{ gap: 14 }}>
        <button
          type="button"
          onClick={() => openHelp(config.id)}
          aria-label="How to play"
          className="text-ink"
        >
          <HelpCircle size={20} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="More"
          aria-expanded={menuOpen}
          className="text-ink"
        >
          <MoreHorizontal size={20} strokeWidth={1.7} />
        </button>
      </div>

      {menuOpen && (
        <div
          className="anim-fade absolute right-4 top-full z-40 w-56 bg-paper"
          style={{ border: "1px solid var(--hair-14)", boxShadow: "var(--shadow-3)" }}
        >
          <Link
            href={`/games/${config.id}/${addDays(date, -1)}`}
            className="row-hover hair-b block px-4 py-3"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => setMenuOpen(false)}
          >
            Yesterday&rsquo;s puzzle
          </Link>
          <Link
            href="/archive"
            className="row-hover hair-b block px-4 py-3"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => setMenuOpen(false)}
          >
            All {config.title} puzzles
          </Link>
          <button
            type="button"
            className="row-hover block w-full px-4 py-3 text-left"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => {
              onReset();
              setMenuOpen(false);
            }}
          >
            Start over
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * The play clock, with a friend's time beside it when the page came from their
 * challenge. Once the reader runs past it, the target goes struck through:
 * there's still the headline number to win on, but the clock is lost.
 */
function PaceClock({
  elapsedMs,
  challenge,
}: {
  elapsedMs: number;
  challenge: Challenge | null;
}) {
  if (!challenge?.won) return <span>{formatClock(elapsedMs)}</span>;
  const behind = elapsedMs > challenge.elapsedMs;
  return (
    <span>
      {formatClock(elapsedMs)}
      <span
        style={{
          marginLeft: 6,
          color: behind ? "var(--color-mute)" : "var(--color-ink)",
          textDecoration: behind ? "line-through" : undefined,
        }}
        title={`${challengerName(challenge)}'s time`}
      >
        vs {formatClock(challenge.elapsedMs)}
      </span>
    </span>
  );
}
