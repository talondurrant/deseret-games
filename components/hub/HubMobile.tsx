"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import { GameMark } from "@/components/ui/GameArt";
import { SolvedBadge, TodayProgress } from "@/components/ui/Solved";
import DoneForToday from "@/components/news/DoneForToday";
import { formatDateline, type PuzzleDate } from "@/lib/games/date";
import StreakPrompt from "./StreakPrompt";
import type { useHubModel } from "./useHubModel";
import type { NewsStory } from "@/lib/news";

/**
 * `1a` — the mobile hub. Newspaper grid: dateline, section head over the
 * emphatic rule, the streak prompt, then every game as an equal in a hairline
 * grid where the 1px gap *is* the rule.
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
  const { all, allSolved, stats } = model;

  return (
    <div className="pb-8">
      <div style={{ padding: "16px 20px 0" }}>
        <div className="dateline">{formatDateline(today)}</div>
        <SectionHead title="Today's puzzles" className="mt-2" />
        <TodayProgress states={all.map((g) => g.status)} className="mt-3" />
      </div>

      <div style={{ padding: "16px 20px 0" }}>
        <StreakPrompt model={model} />
      </div>

      <div style={{ padding: "26px 20px 0" }}>
        <div className="hair-b flex items-center justify-between pb-2">
          <span className="strap">Today&apos;s games</span>
          <Link href="/archive" className="link-meta flex items-center gap-1">
            Archive
            <ArrowRight size={12} strokeWidth={2} />
          </Link>
        </div>
        <div className="hairgrid mt-px grid-cols-2">
          {all.map(({ config, gridMeta, status }) => (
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

      {allSolved && (
        <div style={{ padding: "26px 20px 0" }}>
          <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} />
        </div>
      )}

      {/* In-feed ad, between decisions — never mid-solve. */}
      <div style={{ padding: "26px 20px 0" }}>
        <AdSlot width={300} height={250} note="in-feed" fullWidth />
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
