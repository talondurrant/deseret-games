"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Share } from "lucide-react";
import { SITE_URL } from "@/lib/site";
import ShareSheet from "./ShareSheet";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import { GameMark } from "@/components/ui/GameArt";
import NewsBrief from "@/components/news/NewsBrief";
import DoneForToday from "@/components/news/DoneForToday";
import KeepPlaying from "@/components/news/KeepPlaying";
import { usePlay, usePlayRuntime } from "@/lib/games/playStore";
import { useAggregateStats } from "@/lib/games/record";
import { useHubModel } from "@/components/hub/useHubModel";
import { PageLayout } from "@/components/chrome/AppShell";
import { formatClock } from "@/lib/games/format";
import type { GameConfig } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";
import type { NewsStory } from "@/lib/news";

/**
 * `1a` results — replaces the play view on the same URL when the puzzle is
 * finished. This is where the post-game ad slot lives: between decisions, never
 * mid-solve, and never as a full-screen takeover.
 *
 * It brings its own `PageLayout` so that what follows the result — the sign-off
 * on the last of today's set, else a nudge to the puzzles still waiting, with
 * the news under either — sits under the whole page grid, full width and below
 * the rail, as on the hub.
 */
export default function ResultsCard({
  config,
  date,
  today,
  isToday,
  news,
  justFinished,
  onReplay,
}: {
  config: GameConfig;
  date: PuzzleDate;
  today: PuzzleDate;
  isToday: boolean;
  news: NewsStory[];
  /** Finished on this visit, not reopened: lead with the share sheet. */
  justFinished: boolean;
  onReplay(): void;
}) {
  const status = usePlay<unknown, unknown, string>((s) => s.status);
  const elapsedMs = usePlay<unknown, unknown, number>((s) => s.elapsedMs);
  const board = usePlay<unknown, unknown, unknown>((s) => s.board);
  const moveCount = usePlay<unknown, unknown, number>((s) => s.moves.length);
  const { rules, puzzle } = usePlayRuntime();
  const stats = useAggregateStats(today);
  const { all, allSolved, finished } = useHubModel(today);
  // A fresh result opens on the share sheet; a revisit doesn't.
  const [sharing, setSharing] = useState(justFinished);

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
  // The last of today's set: sign off and hand the reader to the news.
  const doneForToday = isToday && allSolved;
  // Otherwise, nudge the reader on to today's puzzles still waiting — bar this
  // one, which a loss leaves unsolved but finished.
  const remaining = doneForToday
    ? []
    : all.filter((g) => g.config.id !== config.id && g.status !== "solved");

  // Today's finished set, for sharing the whole day. This game's share lines
  // come from the live board: its save may not have landed when the sheet opens.
  const day = useMemo(
    () =>
      isToday
        ? finished.map((r) =>
            r.config.id === config.id ? { ...r, won, elapsedMs, share: summary.share ?? [] } : r,
          )
        : undefined,
    [isToday, finished, config.id, won, elapsedMs, summary],
  );

  const afterResults = (wide: boolean) =>
    doneForToday ? (
      <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} wide={wide} />
    ) : remaining.length > 0 ? (
      <KeepPlaying all={all} remaining={remaining} stories={news} wide={wide} />
    ) : news.length > 0 ? (
      <section>
        <div className="rule-strong-t pt-3">
          <span className="strap">Read next</span>
        </div>
        <NewsBrief stories={news} wide={wide} />
      </section>
    ) : null;

  return (
    <>
      <PageLayout>
        <div className="mx-auto w-full pb-2 lg:max-w-[600px]">
          {/* Results replace play, mobile nav and all — so on mobile the way out lives here. */}
          <nav
            className="hair-b flex items-center justify-between lg:hidden"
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
                onClick={() => setSharing(true)}
                className="btn btn-primary flex-1 gap-2"
                style={{ height: 48 }}
              >
                <Share size={17} strokeWidth={2} aria-hidden />
                Share result
              </button>
              {next ? (
                <Link
                  href={`/games/${next.config.id}`}
                  className="btn btn-outline flex-1"
                  style={{ height: 48 }}
                >
                  Next: {next.config.shortTitle}
                </Link>
              ) : doneForToday && news.length > 0 ? (
                <a href="#news" className="btn btn-outline flex-1" style={{ height: 48 }}>
                  Read the news
                </a>
              ) : (
                <Link href="/stats" className="btn btn-outline flex-1" style={{ height: 48 }}>
                  See the boards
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

          {sharing && (
            <ShareSheet
              config={config}
              date={date}
              won={won}
              elapsedMs={elapsedMs}
              summary={summary}
              streak={stats.currentStreak}
              day={day}
              total={all.length}
              // Just closed out the set: lead with the whole day.
              startWithDay={justFinished && doneForToday}
              onClose={() => setSharing(false)}
            />
          )}

          <div style={{ padding: "24px 20px 0" }}>
            <AdSlot width={300} height={250} note="post-game" fullWidth />
          </div>

          <div style={{ padding: "26px 20px 0" }}>
            <DailyReminder />
          </div>
        </div>
      </PageLayout>

      <div id="news" className="scroll-mt-4">
        <div className="mx-auto w-full max-w-[520px] px-5 pb-8 lg:hidden">
          {afterResults(false)}
        </div>
        <div className="mx-auto hidden w-full max-w-[1280px] px-7 pb-7 lg:block">
          {afterResults(true)}
        </div>
      </div>
    </>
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

