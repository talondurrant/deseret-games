"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import Bullet from "@/components/ui/Bullet";
import { GameCover, GameMark } from "@/components/ui/GameArt";
import { SolvedBadge, SolvedStamp, TodayProgress } from "@/components/ui/Solved";
import DoneForToday from "@/components/news/DoneForToday";
import { formatDateline, weekdayIndex, type PuzzleDate } from "@/lib/games/date";
import { weekClosingLine, type useHubModel } from "./useHubModel";
import type { NewsStory } from "@/lib/news";

/**
 * `1a` — the mobile hub. Newspaper grid: dateline, section head over the
 * emphatic rule, one hero game card, then the other four in a hairline grid
 * where the 1px gap *is* the rule.
 */
export default function HubMobile({
  today,
  model,
  news,
}: {
  today: PuzzleDate;
  model: ReturnType<typeof useHubModel>;
  news: NewsStory[];
}) {
  const { featured, supporting, all, allSolved, stats, week } = model;
  const solvedDays = week.filter((d) => d.solved).length;

  return (
    <div className="pb-8">
      <div style={{ padding: "16px 20px 0" }}>
        <div className="dateline">{formatDateline(today)}</div>
        <SectionHead title="Today's puzzles" className="mt-2" />
        <TodayProgress states={all.map((g) => g.status)} className="mt-3" />
      </div>

      {allSolved && (
        <div style={{ padding: "20px 20px 4px" }}>
          <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} />
        </div>
      )}

      {/* Hero game card */}
      <div style={{ padding: "16px 20px 0" }}>
        <div style={{ border: "1px solid var(--hair-14)" }}>
          <div className="relative">
            <GameCover gameId={featured.config.id} height={150} className="hair-b" />
            {featured.status === "solved" && <SolvedStamp ms={featured.solveMs} />}
          </div>
          <div style={{ padding: "16px 16px 18px" }}>
            <div className="eyebrow">
              {featured.config.title} · {featured.config.cadence}
            </div>
            <h2
              className="display"
              style={{ marginTop: 8, fontSize: 22, lineHeight: 1.15 }}
            >
              {featured.config.heroHed}
            </h2>
            <p className="deck" style={{ marginTop: 8, fontSize: 14 }}>
              {featured.config.heroDeck}
            </p>
            <div className="mt-4 flex items-center gap-4">
              <Link
                href={`/games/${featured.config.id}`}
                className={`btn flex-1 ${featured.status === "solved" ? "btn-outline" : "btn-primary"}`}
                style={{ height: 48 }}
              >
                {featured.ctaLabel}
              </Link>
              <span
                className="shrink-0"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontSize: 12,
                  color: "var(--color-ink-2)",
                }}
              >
                {featured.config.avgLabel.replace(" average", "")}
                <Bullet />
                Streak {stats.currentStreak}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* All games — omitted when the featured game is the only one. */}
      {supporting.length > 0 && (
        <div style={{ padding: "26px 20px 0" }}>
          <div className="hair-b flex items-center justify-between pb-2">
            <span className="strap">All games</span>
            <Link href="/archive" className="link-meta flex items-center gap-1">
              Archive
              <ArrowRight size={12} strokeWidth={2} />
            </Link>
          </div>
          <div className="hairgrid mt-px grid-cols-2">
            {supporting.map(({ config, gridMeta, status }) => (
              <Link
                key={config.id}
                href={`/games/${config.id}`}
                className="row-hover relative flex flex-col"
                style={{
                  padding: "16px 14px",
                  minHeight: 104,
                  background: status === "solved" ? "var(--color-tint)" : undefined,
                }}
              >
                {status === "solved" && (
                  <span className="absolute right-3 top-3">
                    <SolvedBadge />
                  </span>
                )}
                <GameMark gameId={config.id} size={36} />
                <span
                  className="display mt-auto"
                  style={{ paddingTop: 12, fontSize: 16, lineHeight: 1.15 }}
                >
                  {config.title}
                </span>
                <span
                  style={{
                    marginTop: 5,
                    fontFamily: "var(--font-ui)",
                    fontSize: 11.5,
                    fontWeight: status === "solved" ? 600 : undefined,
                    color: status === "solved" ? "var(--color-true)" : "var(--color-ink-2)",
                  }}
                >
                  {gridMeta}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* In-feed ad, between decisions — never mid-solve. */}
      <div style={{ padding: "26px 20px 0" }}>
        <AdSlot width={300} height={250} note="in-feed" fullWidth />
      </div>

      {/* Your week */}
      <div style={{ padding: "26px 20px 0" }}>
        <div className="bg-accent" style={{ padding: "18px 18px 20px" }}>
          <div className="eyebrow">Your week</div>
          <div className="mt-3 flex gap-2">
            {week.map(({ date, solved }) => (
              <div
                key={date}
                className="flex flex-1 items-center justify-center"
                style={{
                  height: 44,
                  background: solved ? "var(--color-ink)" : "rgba(0,0,0,.12)",
                  color: solved ? "var(--color-paper)" : "var(--color-ink)",
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 13,
                }}
                title={date}
              >
                {WEEKDAY_INITIALS[mondayIndex(date)]}
              </div>
            ))}
          </div>
          <p
            className="deck"
            style={{ marginTop: 14, fontSize: 13, color: "var(--color-true)" }}
          >
            {weekClosingLine(solvedDays)}
          </p>
        </div>
      </div>

      <div style={{ padding: "26px 20px 0" }}>
        <DailyReminder />
      </div>

      <div style={{ padding: "26px 20px 0" }}>
        <SubscribePrompt />
      </div>
    </div>
  );
}

// Monday-start initials, matching the mock's M T W T F S S row.
const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * Label from the date itself rather than the loop counter, so a re-ordered week
 * array can't silently mislabel its cells.
 */
function mondayIndex(date: PuzzleDate): number {
  return (weekdayIndex(date) + 6) % 7;
}
