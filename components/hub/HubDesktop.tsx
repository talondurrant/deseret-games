"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import DailyReminder from "@/components/ui/DailyReminder";
import { GameCover } from "@/components/ui/GameArt";
import { SolvedBadge, TodayProgress } from "@/components/ui/Solved";
import DoneForToday from "@/components/news/DoneForToday";
import type { NewsStory } from "@/lib/news";
import StreakPrompt from "./StreakPrompt";
import type { useHubModel } from "./useHubModel";

/**
 * `2c` — the desktop hub. The same games and the same states as the mobile
 * hub, re-hosted in the 1280px editorial grid: the streak prompt leads, then
 * every game as an equal card. No game is featured over the others. The rail
 * comes from `PageLayout`.
 */
export default function HubDesktop({
  model,
  news,
}: {
  model: ReturnType<typeof useHubModel>;
  news: NewsStory[];
}) {
  const { all, allSolved, stats } = model;

  return (
    <div>
      <SectionHead
        title="Today's puzzles"
        size="desktop"
        meta={`Streak ${stats.currentStreak}`}
      />
      <TodayProgress states={all.map((g) => g.status)} className="mt-4" />

      <div className="mt-6">
        <StreakPrompt model={model} wide />
      </div>

      <div className="mt-8">
        <div className="hair-b flex items-center justify-between pb-2">
          <span className="strap">Today&apos;s games</span>
          <Link href="/archive" className="link-meta flex items-center gap-1">
            Archive
            <ArrowRight size={12} strokeWidth={2} />
          </Link>
        </div>
        <div
          className="hairgrid mt-px"
          style={{ gridTemplateColumns: `repeat(${Math.min(all.length, 4)}, minmax(0, 1fr))` }}
        >
          {all.map(({ config, listMeta, ctaLabel, status }) => (
            <Link
              key={config.id}
              href={`/games/${config.id}`}
              className="row-hover flex min-w-0 flex-col overflow-hidden"
              style={{ background: status === "solved" ? "var(--color-tint)" : undefined }}
            >
              <GameCover gameId={config.id} height={132} className="hair-b" />
              <div className="flex flex-1 flex-col" style={{ padding: "16px 16px 18px" }}>
                {/* The solved mark sits by the title, never over the art. */}
                <span className="flex items-center justify-between gap-3">
                  <span className="display" style={{ fontSize: 22, lineHeight: 1.1 }}>
                    {config.title}
                  </span>
                  {status === "solved" && <SolvedBadge size={24} />}
                </span>
                <span className="deck" style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.4 }}>
                  {config.rule}
                </span>
                <span
                  className="mt-auto flex items-end justify-between gap-3"
                  style={{ paddingTop: 14, fontFamily: "var(--font-ui)", fontSize: 12 }}
                >
                  <span
                    style={{
                      fontWeight: status === "solved" ? 600 : undefined,
                      color: status === "solved" ? "var(--color-true)" : "var(--color-ink-2)",
                    }}
                  >
                    {listMeta}
                  </span>
                  <span
                    className="flex shrink-0 items-center gap-1"
                    style={{ fontWeight: 600, color: "var(--color-ink)" }}
                  >
                    {ctaLabel}
                    <ArrowRight size={12} strokeWidth={2} />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {allSolved && (
        <div className="mt-8">
          <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} wide />
        </div>
      )}

      <div className="mt-8">
        <AdSlot width={728} height={90} note="between hub sections" fullWidth />
      </div>

      <div className="mt-8">
        <DailyReminder wide />
      </div>
    </div>
  );
}
