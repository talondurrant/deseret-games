"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { SITE_URL } from "@/lib/site";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import { GameMark } from "@/components/ui/GameArt";
import StoryThumb from "@/components/ui/StoryThumb";
import { usePlay, usePlayRuntime } from "@/lib/games/playStore";
import { useAggregateStats } from "@/lib/games/record";
import { useHubModel } from "@/components/hub/useHubModel";
import { formatClock } from "@/lib/games/format";
import { SEED_READ_NEXT } from "@/lib/games/seed";
import type { GameConfig } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * `1a` results — replaces the play view on the same URL when the puzzle is
 * finished. This is where the post-game ad slot lives: between decisions, never
 * mid-solve, and never as a full-screen takeover.
 */
export default function ResultsCard({
  config,
  date,
  today,
  isToday,
  onReplay,
}: {
  config: GameConfig;
  date: PuzzleDate;
  today: PuzzleDate;
  isToday: boolean;
  onReplay(): void;
}) {
  const status = usePlay<unknown, unknown, string>((s) => s.status);
  const elapsedMs = usePlay<unknown, unknown, number>((s) => s.elapsedMs);
  const board = usePlay<unknown, unknown, unknown>((s) => s.board);
  const moveCount = usePlay<unknown, unknown, number>((s) => s.moves.length);
  const { rules, puzzle } = usePlayRuntime();
  const stats = useAggregateStats(today);
  const { all } = useHubModel(today);
  const [shared, setShared] = useState(false);

  const won = status === "won";
  const summary = useMemo(
    () => rules.summary?.(board, puzzle, { won, elapsedMs, moveCount }) ?? {},
    [rules, board, puzzle, won, elapsedMs, moveCount],
  );
  // Time and Streak always; then the game's own stats, else the move count.
  const extraStats = summary.stats?.length
    ? summary.stats.slice(0, 2)
    : [{ label: "Moves", value: String(moveCount) }];
  // The secondary CTA routes to the next unplayed game of the day.
  const next = all.find((g) => g.config.id !== config.id && g.status !== "solved");

  const share = async () => {
    const text = [
      `Deseret News ${config.title} — ${date}`,
      `${won ? "Solved" : "Gave up"} in ${formatClock(elapsedMs)}`,
      ...(summary.share ?? []),
      `Streak ${stats.currentStreak}`,
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({ title: "Deseret News Games", text });
      } else {
        await navigator.clipboard.writeText(text);
      }
      setShared(true);
    } catch {
      // Dismissed or unsupported — leave the button as it was.
    }
  };

  return (
    <div className="mx-auto w-full pb-2 lg:max-w-[600px]">
      {/* Results replace play, mobile nav and all — so the way out lives here. */}
      <nav
        className="hair-b flex items-center justify-between"
        style={{ padding: "12px 16px", fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 13 }}
      >
        <Link href="/" className="flex items-center gap-1 text-ink hover:text-true hover:underline">
          <ChevronLeft size={18} strokeWidth={1.8} />
          All puzzles
        </Link>
        <a href={SITE_URL} className="flex items-center gap-1 text-ink hover:text-true hover:underline">
          Deseret News
          <ArrowUpRight size={15} strokeWidth={1.8} />
        </a>
      </nav>
      <div className="hair-b text-center" style={{ padding: "26px 20px 24px" }}>
        <GameMark gameId={config.id} size={56} className="mx-auto mb-3" />
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 10,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "var(--color-ink-2)",
          }}
        >
          {won ? "Solved" : "Unsolved"}
        </div>
        <h1
          className="display dot"
          style={{ marginTop: 8, fontSize: 32, lineHeight: 1.05 }}
        >
          {won ? "Well played" : "Better luck tomorrow"}
        </h1>

        <div className="mt-5 flex items-start justify-center" style={{ gap: 26 }}>
          <Stat value={formatClock(elapsedMs)} label="Time" />
          <Stat value={String(stats.currentStreak)} label="Streak" />
          {extraStats.map(({ label, value }) => (
            <Stat key={label} value={value} label={label} />
          ))}
        </div>
        {summary.caption && (
          <p className="deck mt-4 text-center" style={{ fontSize: 15 }}>
            {summary.caption}
          </p>
        )}

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={share}
            className="btn btn-primary flex-1"
            style={{ height: 48 }}
          >
            {shared ? "Copied" : "Share result"}
          </button>
          {next ? (
            <Link
              href={`/games/${next.config.id}`}
              className="btn btn-outline flex-1"
              style={{ height: 48 }}
            >
              Next: {next.config.shortTitle}
            </Link>
          ) : (
            <Link href="/you" className="btn btn-outline flex-1" style={{ height: 48 }}>
              Your record
            </Link>
          )}
        </div>

        <Link href="/" className="btn btn-outline mt-2.5 w-full" style={{ height: 48 }}>
          Back to all puzzles
        </Link>

        {/*
          Not in the mock, but the hub offers "Replay" on a solved puzzle and
          that has to land somewhere playable.
        */}
        <button
          type="button"
          onClick={onReplay}
          className="link-meta mt-4"
          style={{ fontWeight: 400, fontSize: 13, fontFamily: "var(--font-text)" }}
        >
          Play {isToday ? "again" : "this puzzle again"}
        </button>
      </div>

      <div style={{ padding: "20px 20px 0" }}>
        <AdSlot width={300} height={250} note="post-game" fullWidth />
      </div>

      <div style={{ padding: "26px 20px 0" }}>
        <DailyReminder />
      </div>

      <div style={{ padding: "26px 20px 0" }}>
        <div className="rule-strong-t pt-3">
          <span className="strap">Read next</span>
        </div>
        <div className="mt-2">
          {SEED_READ_NEXT.map(({ eyebrow, hed, thumb }, i) => (
            <div
              key={hed}
              className="flex items-start gap-3.5 py-3.5"
              style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}
            >
              <StoryThumb kind={thumb} width={76} height={56} />
              <div className="min-w-0">
                <div
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontWeight: 600,
                    fontSize: 9.5,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--color-true)",
                  }}
                >
                  {eyebrow}
                </div>
                <div
                  className="display"
                  style={{ marginTop: 5, fontSize: 15, lineHeight: 1.2 }}
                >
                  {hed}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="display" style={{ fontSize: 26, lineHeight: 1 }}>
        {value}
      </div>
      <div
        style={{
          marginTop: 6,
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 9.5,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--color-ink-2)",
        }}
      >
        {label}
      </div>
    </div>
  );
}
