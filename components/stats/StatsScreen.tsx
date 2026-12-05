"use client";

import { useMemo, useState } from "react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import Newsletter from "@/components/ui/Newsletter";
import Bullet from "@/components/ui/Bullet";
import Link from "next/link";
import { GAMES } from "@/lib/games/registry";
import { useAggregateStats, useByGame, useSolveChart } from "@/lib/games/record";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";

/**
 * `2a` stats. Four KPIs, a solve-time chart, a per-game table, and a share
 * card — the same column re-hosted with a rail on desktop. Every figure is the
 * reader's own; a first-time reader sees zeros and invitations, not a fixture.
 */
export default function StatsScreen({ today }: { today: PuzzleDate }) {
  const stats = useAggregateStats(today);
  const byGame = useByGame();
  const chart = useSolveChart(12);
  const [shared, setShared] = useState(false);

  const chartGame = GAMES[chart.gameId];
  const bars = useMemo(() => chart.bars.map((b) => b.ms), [chart.bars]);
  const fastest = bars.length ? Math.min(...bars) : 0;
  const latest = chart.bars[chart.bars.length - 1];

  /**
   * Bar height is plotted as speed against the median, not against the fastest
   * time. Scaling off the fastest lets one freak solve flatten every other bar
   * to the floor — which is exactly what a quick click-through produces. The
   * median holds the shape of the distribution and outliers just saturate.
   */
  const median = [...bars].sort((a, b) => a - b)[Math.floor(bars.length / 2)] ?? 1;
  const barHeight = (ms: number) =>
    Math.min(100, Math.max(18, Math.round((median / ms) * 58)));

  const share = async () => {
    const summary = `Deseret News Games — streak ${stats.currentStreak}, ${stats.totalSolved} puzzles solved`;
    try {
      if (navigator.share) await navigator.share({ text: summary });
      else await navigator.clipboard.writeText(summary);
      setShared(true);
    } catch {
      // Dismissed or unsupported.
    }
  };

  return (
    <div className="mx-auto w-full max-w-[520px] pb-8 lg:grid lg:max-w-[1280px] lg:grid-cols-[1fr_300px] lg:gap-7 lg:p-7">
      <div className="lg:max-w-[600px]">
        <div className="px-5 pt-4 lg:px-0 lg:pt-0">
          <SectionHead title="Your record" />
        </div>

        {/* KPI quad */}
        <div className="hairgrid mt-4 grid-cols-2">
          {[
            [String(stats.currentStreak), "Current streak"],
            [String(stats.bestStreak), "Best streak"],
            [String(stats.totalSolved), "Puzzles solved"],
            [stats.completionRate === null ? "—" : `${stats.completionRate}%`, "Completion"],
          ].map(([value, label]) => (
            <div
              key={label}
              className="text-center"
              style={{ padding: "14px 4px 16px" }}
            >
              <div className="display" style={{ fontSize: 30, lineHeight: 1 }}>
                {value}
              </div>
              <div
                style={{
                  marginTop: 7,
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
          ))}
        </div>

        {/* Solve-time chart */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="rule-strong-t flex items-baseline justify-between pt-3">
            <span className="strap">{chartGame.shortTitle} solve times</span>
            <span
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: 11.5,
                color: "var(--color-ink-2)",
              }}
            >
              {bars.length ? `Last ${bars.length} ${bars.length === 1 ? "solve" : "solves"}` : ""}
            </span>
          </div>

          {bars.length === 0 ? (
            <p className="deck mt-4" style={{ fontSize: 14 }}>
              Your {chartGame.shortTitle} times show up here once you&rsquo;ve solved one.{" "}
              <Link href={`/games/${chartGame.id}`} className="underline">
                Play today&rsquo;s
              </Link>
            </p>
          ) : (
            <>
            <div className="mt-5 flex items-end gap-[5px]" style={{ height: 120 }}>
              {bars.map((ms, i) => {
                // The yellow bar is today's solve, when there is one.
                const last = i === bars.length - 1 && latest?.date === today;
                const best = ms === fastest;
                const height = barHeight(ms);
                return (
                  <div
                    key={i}
                    className="flex-1"
                    title={formatShortClock(ms)}
                    style={{
                      height: `${height}%`,
                      background: last
                        ? "var(--color-accent)"
                        : best
                          ? "var(--color-ink)"
                          : "var(--color-tint)",
                      border: last || best ? "none" : "1px solid rgba(0,0,0,.1)",
                    // A short history shouldn't stretch into slabs.
                    maxWidth: 40,
                    }}
                  />
                );
              })}
            </div>

            <div
              className="mt-2 flex items-baseline justify-between"
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: 11,
                color: "var(--color-mute)",
              }}
            >
              <span>{formatShortDate(chart.bars[0].date)}</span>
              <span>
                Personal best {formatShortClock(fastest)}
                {latest?.date === today && (
                  <>
                    <Bullet />
                    today {formatShortClock(latest.ms)}
                  </>
                )}
              </span>
            </div>
            </>
          )}
        </div>

        {/* By game */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="rule-strong-t pt-3">
            <span className="strap">By game</span>
          </div>
          <div className="mt-1">
            {byGame.map(({ id, played, solved, averageMs }, i) => (
              <div
                key={id}
                className="flex items-baseline justify-between gap-4 py-3.5"
                style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}
              >
                <span style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
                  {GAMES[id].title}
                </span>
                <span
                  className="shrink-0"
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontSize: 12,
                    color: "var(--color-ink-2)",
                  }}
                >
                  {played === 0 ? (
                    "Not played yet"
                  ) : (
                    <>
                      {solved} solved
                      {averageMs !== null && (
                        <>
                          <Bullet />
                          avg {formatShortClock(averageMs)}
                        </>
                      )}
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Statewide callout */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="bg-tint" style={{ padding: "18px 18px 20px" }}>
            <div className="strap" style={{ fontSize: 10, letterSpacing: "0.16em" }}>
              {stats.totalSolved ? "Your record" : "Get started"}
            </div>
            <p
              className="display"
              style={{ marginTop: 8, fontSize: 20, lineHeight: 1.2 }}
            >
              {stats.totalSolved === 0
                ? "Solve today\u2019s puzzles to start a streak."
                : stats.currentStreak > 1
                  ? `${stats.currentStreak} days running, ${stats.totalSolved} puzzles solved.`
                  : `${stats.totalSolved} ${stats.totalSolved === 1 ? "puzzle" : "puzzles"} solved. ${
                      stats.currentStreak === 1
                        ? "Come back tomorrow to keep your streak going."
                        : "Solve one today to start a new streak."
                    }`}
            </p>
            {stats.totalSolved > 0 ? (
              <button
                type="button"
                onClick={share}
                className="btn btn-primary mt-4 w-full"
                style={{ height: 44 }}
              >
                {shared ? "Copied" : "Share your record"}
              </button>
            ) : (
              <Link
                href="/"
                className="btn btn-primary mt-4 w-full"
                style={{ height: 44 }}
              >
                Today&rsquo;s puzzles
              </Link>
            )}
          </div>
        </div>

        <div className="mt-7 px-5 lg:hidden">
          <AdSlot width={300} height={250} note="below your record" fullWidth />
        </div>
      </div>

      <aside className="hidden lg:flex lg:flex-col lg:gap-7">
        <AdSlot width={300} height={600} />
        <Newsletter />
      </aside>
    </div>
  );
}
