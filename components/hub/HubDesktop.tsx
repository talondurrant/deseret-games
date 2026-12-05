"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import CoverCard from "@/components/ui/CoverCard";
import Newsletter from "@/components/ui/Newsletter";
import { Swatch } from "@/components/ui/Placeholder";
import { dayCellStyle } from "@/components/ui/DayCell";
import { formatShortClock } from "@/lib/games/format";
import { useByGame } from "@/lib/games/record";
import type { PuzzleDate } from "@/lib/games/date";
import type { useHubModel } from "./useHubModel";

/**
 * `2c` — the desktop hub. The same five games and the same states as the mobile
 * hub, re-hosted in the 1280px editorial grid: a yellow cover card as the hero,
 * the rest as a hairline list, and one rail.
 */
export default function HubDesktop({
  today,
  model,
}: {
  today: PuzzleDate;
  model: ReturnType<typeof useHubModel>;
}) {
  const { featured, supporting, stats, week } = model;
  const featuredAverage =
    useByGame().find((g) => g.id === featured.config.id)?.averageMs ?? null;

  return (
    <div className="grid gap-7" style={{ gridTemplateColumns: "1fr 300px" }}>
      <div>
        <SectionHead
          title="Today's puzzles"
          size="desktop"
          meta={`Streak ${stats.currentStreak} · ${stats.solvedToday} of ${stats.totalToday} solved`}
        />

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
          />

          {/*
            `self-start` matters: the hairgrid paints the hairline colour as its
            own background, so letting it stretch to the hero's height would
            leave a stray grey band under the last row.
          */}
          {supporting.length > 0 && (
            <div className="hairgrid self-start">
              {supporting.map(({ config, listMeta }) => (
                <Link
                  key={config.id}
                  href={`/games/${config.id}`}
                  className="row-hover flex items-center gap-4"
                  style={{ padding: "14px 16px" }}
                >
                  <Swatch size={40} />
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
                        color: "var(--color-ink-2)",
                      }}
                    >
                      {listMeta}
                    </span>
                  </span>
                  <ChevronRight
                    size={18}
                    strokeWidth={1.7}
                    className="shrink-0 text-ink-2"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          )}
        </div>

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
      </div>

      {/* --- Rail --------------------------------------------------------- */}
      <aside className="flex flex-col gap-7">
        <div style={{ border: "1px solid var(--hair-14)", padding: 16 }}>
          <div className="strap" style={{ fontSize: 10, letterSpacing: "0.16em" }}>
            Your record
          </div>
          <div className="mt-3 flex items-end gap-6">
            <Kpi value={String(stats.currentStreak)} label="Streak" />
            <Kpi value={String(stats.totalSolved)} label="Solved" />
            <Kpi
              value={featuredAverage === null ? "—" : formatShortClock(featuredAverage)}
              label="Average"
            />
          </div>
          <Link
            href="/stats"
            className="link-meta mt-4 flex items-center gap-1"
            style={{ fontWeight: 400, fontSize: 13, fontFamily: "var(--font-text)" }}
          >
            Full stats
            <ArrowRight size={12} strokeWidth={2} />
          </Link>
        </div>

        <AdSlot width={300} height={600} />
        <Newsletter />
      </aside>
    </div>
  );
}

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="display" style={{ fontSize: 26, lineHeight: 1 }}>
        {value}
      </div>
      <div
        style={{
          marginTop: 5,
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

/** "Mon 18" — the day label above each cell in the week strip. */
function weekLabel(date: PuzzleDate): string {
  const d = new Date(`${date}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
  }).format(d);
  return `${weekday} ${d.getUTCDate()}`;
}
