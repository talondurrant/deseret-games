"use client";

import { useMemo, useState } from "react";
import Bullet from "@/components/ui/Bullet";
import Link from "next/link";
import { GAMES } from "@/lib/games/registry";
import { useAggregateStats, useByGame, useSolveChart } from "@/lib/games/record";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";

/**
 * The reader's record, as shown on the You page: four KPIs, a solve-time chart,
 * and a per-game list. Every figure is the reader's own; a
 * first-time reader sees zeros and invitations, not a fixture.
 */
export default function ReaderRecord({ today }: { today: PuzzleDate }) {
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
    <section className="mt-8">
      <div className="px-5 lg:px-0">
        <div className="rule-strong-t flex items-baseline justify-between gap-4 pt-3">
          <span className="strap">Your stats</span>
          <span className="flex items-baseline gap-4">
            {stats.totalSolved > 0 && (
              <button type="button" onClick={share} className="link-meta">
                {shared ? "Copied" : "Share"}
              </button>
            )}
            <Link href="/stats" className="link-meta">
              Leaderboards &rarr;
            </Link>
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="hairgrid mt-4 grid-cols-2 lg:grid-cols-4">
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
            <div className="kpi-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-7 grid gap-7 px-5 lg:grid-cols-2 lg:px-0">
      {/* Solve-time chart */}
      <div>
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
      <div>
        <div className="rule-strong-t flex items-baseline justify-between pt-3">
          <span className="strap">By game</span>
          <span
            style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, color: "var(--color-ink-2)" }}
          >
            Solved &middot; average
          </span>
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

      </div>
    </section>
  );
}
