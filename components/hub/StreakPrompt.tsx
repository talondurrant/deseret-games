"use client";

import Image from "next/image";
import Link from "next/link";
import { weekdayIndex } from "@/lib/games/date";
import type { useHubModel } from "./useHubModel";

/**
 * The hub's lead: a prompt to keep the daily streak, not a pitch for any one
 * game. A day only counts once every puzzle is solved, so the copy speaks to
 * today's set as a whole and the CTA just walks the reader to the next one.
 * The week strip lives here too — it's the streak, drawn out, with part-done
 * days partly filled.
 */
export default function StreakPrompt({
  model,
  wide = false,
}: {
  model: ReturnType<typeof useHubModel>;
  wide?: boolean;
}) {
  const { all, allSolved, next, stats, week } = model;
  const streak = stats.currentStreak;
  const total = all.length;
  const left = total - stats.solvedToday;
  const toGo = stats.solvedToday > 0 ? ` ${count(left)} to go.` : "";

  const { eyebrow, hed, deck } = allSolved
    ? {
        eyebrow: `${streak}-day streak`,
        hed: streak === 1 ? "Day one, done." : `Day ${streak}, done.`,
        deck: `All ${count(total).toLowerCase()} puzzles solved. Come back tomorrow to make it ${streak + 1}.`,
      }
    : streak > 0
      ? {
          eyebrow: `${streak}-day streak`,
          hed: `Keep your ${streak}-day streak going`,
          deck: `Solve all ${count(total).toLowerCase()} of today's puzzles to make it ${streak + 1}.${toGo}`,
        }
      : {
          eyebrow: "Daily streak",
          hed: "Start your streak today",
          deck: `Solve all ${count(total).toLowerCase()} of today's puzzles to put day one on the board, then do it again tomorrow.${toGo}`,
        };

  const ctaLabel = !next
    ? null
    : next.status === "in_progress"
      ? `Resume ${next.config.title}`
      : stats.solvedToday === 0
        ? `Start with ${next.config.title}`
        : `Next up: ${next.config.title}`;

  return (
    <section
      className="relative overflow-hidden bg-accent"
      style={{ padding: wide ? "26px 28px 26px" : "18px 18px 20px", color: "var(--color-true)" }}
    >
      <Image
        src="/brand/beehive-black.png"
        alt=""
        aria-hidden
        width={wide ? 220 : 150}
        height={wide ? 220 : 150}
        className="pointer-events-none absolute"
        style={{
          opacity: 0.08,
          right: wide ? -20 : -24,
          bottom: wide ? -50 : -40,
          width: wide ? 220 : 150,
          height: "auto",
        }}
      />

      <div className={`relative ${wide ? "flex items-end gap-10" : ""}`}>
        <div className="min-w-0 flex-1">
          <div className="eyebrow">{eyebrow}</div>
          <h2
            className="display"
            style={{
              marginTop: wide ? 10 : 8,
              fontSize: wide ? 36 : 24,
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
            }}
          >
            {hed}
          </h2>
          <p className="deck" style={{ marginTop: 10, fontSize: wide ? 16 : 14, maxWidth: 440 }}>
            {deck}
          </p>

          {next && (
            <div className="mt-5">
              <Link
                href={`/games/${next.config.id}`}
                className="btn btn-primary"
                style={{ height: 48, padding: "0 26px" }}
              >
                {ctaLabel}
              </Link>
            </div>
          )}
        </div>

        {/* This week: swept days in ink, part-done days filled to match, today outlined. */}
        <div className={wide ? "w-[300px] shrink-0" : "mt-5"}>
          <div className="flex gap-1.5">
            {week.map(({ date, solved, solvedCount, status }) => (
              <div
                key={date}
                className="flex flex-1 items-center justify-center"
                style={{
                  height: 40,
                  background: solved
                    ? "var(--color-ink)"
                    : solvedCount
                      ? `linear-gradient(to top, rgba(0,0,0,.4) ${(solvedCount / total) * 100}%, rgba(0,0,0,.12) 0)`
                      : "rgba(0,0,0,.12)",
                  color: solved ? "var(--color-paper)" : "var(--color-ink)",
                  boxShadow: status === "today" ? "inset 0 0 0 2px var(--color-ink)" : undefined,
                  opacity: status === "future" ? 0.55 : 1,
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 12,
                }}
                title={`${date} · ${solvedCount} of ${total} solved`}
              >
                {WEEKDAY_INITIALS[(weekdayIndex(date) + 6) % 7]}
              </div>
            ))}
          </div>
          <div
            className="mt-2 flex justify-between"
            style={{ fontFamily: "var(--font-ui)", fontSize: 11.5 }}
          >
            <span>This week</span>
            <span>Best {stats.bestStreak}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// Monday-start initials, matching the M T W T F S S row.
const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];

function count(n: number): string {
  return ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][n] ?? String(n);
}
