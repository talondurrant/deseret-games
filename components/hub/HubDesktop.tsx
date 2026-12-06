"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import CoverCard from "@/components/ui/CoverCard";
import { GameMark } from "@/components/ui/GameArt";
import { dayCellStyle } from "@/components/ui/DayCell";
import { SolvedBadge, TodayProgress } from "@/components/ui/Solved";
import DoneForToday from "@/components/news/DoneForToday";
import type { NewsStory } from "@/lib/news";
import type { PuzzleDate } from "@/lib/games/date";
import type { useHubModel } from "./useHubModel";

/**
 * `2c` — the desktop hub. The same five games and the same states as the mobile
 * hub, re-hosted in the 1280px editorial grid: a yellow cover card as the hero,
 * the rest as a hairline list. The rail comes from `PageLayout`.
 */
export default function HubDesktop({
  today,
  model,
  news,
}: {
  today: PuzzleDate;
  model: ReturnType<typeof useHubModel>;
  news: NewsStory[];
}) {
  const { featured, supporting, all, allSolved, stats, week } = model;

  return (
    <div>
      <SectionHead
        title="Today's puzzles"
        size="desktop"
        meta={`Streak ${stats.currentStreak}`}
      />
      <TodayProgress states={all.map((g) => g.status)} className="mt-4" />

      {/* With a single game installed, the hero takes the full width. */}
      <div
        className="mt-6 grid gap-6"
        style={{ gridTemplateColumns: supporting.length ? "1.35fr 1fr" : "1fr" }}
      >
        <CoverCard
          config={featured.config}
          date={today}
          ctaLabel={featured.ctaLabel}
          meta={featured.config.avgLabel}
          size="hero"
          solvedMs={featured.status === "solved" ? featured.solveMs : undefined}
        />

        {/*
          `self-start` matters: the hairgrid paints the hairline colour as its
          own background, so letting it stretch to the hero's height would
          leave a stray grey band under the last row.
        */}
        {supporting.length > 0 && (
          <div className="hairgrid self-start">
            {supporting.map(({ config, listMeta, status }) => (
              <Link
                key={config.id}
                href={`/games/${config.id}`}
                className="row-hover flex items-center gap-4"
                style={{
                  padding: "14px 16px",
                  background: status === "solved" ? "var(--color-tint)" : undefined,
                }}
              >
                <GameMark gameId={config.id} size={44} />
                <span className="min-w-0 flex-1">
                  <span
                    className="display block truncate"
                    style={{ fontSize: 18, lineHeight: 1.15 }}
                  >
                    {config.title}
                  </span>
                  <span
                    className="mt-1 block"
                    style={{
                      fontFamily: "var(--font-ui)",
                      fontSize: 12,
                      fontWeight: status === "solved" ? 600 : undefined,
                      color: status === "solved" ? "var(--color-true)" : "var(--color-ink-2)",
                    }}
                  >
                    {listMeta}
                  </span>
                </span>
                {status === "solved" ? (
                  <SolvedBadge size={26} />
                ) : (
                  <ChevronRight
                    size={18}
                    strokeWidth={1.7}
                    className="shrink-0 text-ink-2"
                    aria-hidden
                  />
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {allSolved && (
        <div className="mt-8">
          <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} wide />
        </div>
      )}

      <div className="mt-7">
        <AdSlot width={728} height={90} note="between hub sections" fullWidth />
      </div>

      <div className="mt-8">
        <SectionHead
          title="This week's archive"
          size="desktop"
          meta={
            <Link href="/archive" className="flex items-center gap-1">
              All months
              <ArrowRight size={12} strokeWidth={2} />
            </Link>
          }
        />
        <div className="hairgrid mt-6" style={{ gridTemplateColumns: "repeat(7, 1fr)" }}>
          {week.map(({ date, status }) => (
            <Link
              key={date}
              href={status === "future" ? "/archive" : `/games/${featured.config.id}/${date}`}
              aria-disabled={status === "future"}
              className={status === "future" ? "pointer-events-none" : "row-hover"}
              style={{ padding: "14px 10px 16px" }}
            >
              <div
                style={{
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 9,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--color-ink-2)",
                }}
              >
                {weekLabel(date)}
              </div>
              <div className="mt-3" style={{ height: 44, ...dayCellStyle(status) }} />
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <DailyReminder wide />
      </div>
    </div>
  );
}

/** "Mon 18" — the day label above each cell in the week strip. */
function weekLabel(date: PuzzleDate): string {
  const d = new Date(`${date}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
  }).format(d);
  return `${weekday} ${d.getUTCDate()}`;
}
