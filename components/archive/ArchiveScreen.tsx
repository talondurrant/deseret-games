"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import Newsletter from "@/components/ui/Newsletter";
import { Swatch } from "@/components/ui/Placeholder";
import { dayCellStyle, Legend } from "@/components/ui/DayCell";
import { gameList, GAMES } from "@/lib/games/registry";
import { dayStatus, useAllHistories, usePlayPeeks } from "@/lib/games/record";
import { SEED_JUMP_BACK_IN } from "@/lib/games/seed";
import {
  addMonths,
  dayOfMonth,
  daysBetween,
  daysInMonth,
  formatMonth,
  formatShortDate,
  formatWeekday,
  startOfMonth,
  weekdayIndex,
  type PuzzleDate,
} from "@/lib/games/date";

/** Seeded "Jump back in" rows, limited to games that are actually installed. */
const JUMP_BACK_IN = SEED_JUMP_BACK_IN.filter((entry) => entry.gameId in GAMES);

/**
 * `2a` archive. The calendar is scoped to one game at a time by the filter
 * chips — a single grid showing five games at once would say nothing.
 *
 * Desktop re-hosts this same column inside the editorial grid with one rail,
 * which is the handoff's general rule for screens it only drew at mobile width.
 */
export default function ArchiveScreen({ today }: { today: PuzzleDate }) {
  const games = gameList();
  const [gameId, setGameId] = useState(games[0].id);
  const [monthAnchor, setMonthAnchor] = useState<PuzzleDate>(startOfMonth(today));

  const config = GAMES[gameId];
  const histories = useAllHistories();
  const record = histories[gameId];

  const days = useMemo(() => daysInMonth(monthAnchor), [monthAnchor]);
  // Blank cells so the 1st lands under its real weekday column.
  const leadingBlanks = weekdayIndex(days[0]);

  const atCurrentMonth = startOfMonth(today) === monthAnchor;
  const atFirstMonth = startOfMonth(config.archiveStart) === monthAnchor;

  const peeks = usePlayPeeks(JUMP_BACK_IN);

  return (
    <div className="mx-auto w-full max-w-[520px] pb-8 lg:grid lg:max-w-[1280px] lg:grid-cols-[1fr_300px] lg:gap-7 lg:p-7">
      <div className="lg:max-w-[600px]">
        <div className="px-5 pt-4 lg:px-0 lg:pt-0">
          <SectionHead title="Archive" />
        </div>

        {/* Game filter chips */}
        <div className="mt-4 flex gap-2 overflow-x-auto px-5 pb-1 lg:px-0">
          {games.map((game) => {
            const active = game.id === gameId;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setGameId(game.id)}
                className="btn shrink-0"
                style={{
                  height: 34,
                  padding: "0 14px",
                  fontSize: 11.5,
                  background: active ? "var(--color-ink)" : "var(--color-paper)",
                  color: active ? "var(--color-paper)" : "var(--color-ink)",
                  border: active ? "1px solid var(--color-ink)" : "1px solid rgba(0,0,0,.2)",
                }}
                aria-pressed={active}
              >
                {game.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Month header */}
        <div className="hair-b mt-4 flex items-center justify-between px-5 pb-3 lg:px-0">
          <button
            type="button"
            onClick={() => setMonthAnchor(addMonths(monthAnchor, -1))}
            disabled={atFirstMonth}
            aria-label="Previous month"
            style={{ color: atFirstMonth ? "var(--color-disable)" : "var(--color-ink)" }}
          >
            <ChevronLeft size={20} strokeWidth={1.7} />
          </button>
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 12,
              letterSpacing: "0.16em",
            }}
          >
            {formatMonth(monthAnchor)}
          </span>
          <button
            type="button"
            onClick={() => setMonthAnchor(addMonths(monthAnchor, 1))}
            disabled={atCurrentMonth}
            aria-label="Next month"
            style={{ color: atCurrentMonth ? "var(--color-disable)" : "var(--color-ink)" }}
          >
            <ChevronRight size={20} strokeWidth={1.7} />
          </button>
        </div>

        {/* Calendar */}
        <div className="px-5 lg:px-0">
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {["S", "M", "T", "W", "T", "F", "S"].map((initial, i) => (
              <div
                key={i}
                className="text-center"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 10,
                  color: "var(--color-mute)",
                }}
              >
                {initial}
              </div>
            ))}

            {Array.from({ length: leadingBlanks }, (_, i) => (
              <div key={`blank-${i}`} aria-hidden />
            ))}

            {days.map((date) => {
              const status = dayStatus(gameId, date, today, record);
              const inert = status === "future" || status === "none";
              const cell = (
                <span
                  className="flex h-full w-full items-center justify-center"
                  style={{ fontFamily: "var(--font-ui)", ...dayCellStyle(status) }}
                >
                  {dayOfMonth(date)}
                </span>
              );

              return (
                <div key={date} style={{ aspectRatio: "1" }}>
                  {inert ? (
                    cell
                  ) : (
                    <Link
                      href={`/games/${gameId}/${date}`}
                      className="block h-full w-full"
                      aria-label={`${config.title}, ${date}, ${status}`}
                    >
                      {cell}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4">
            <Legend />
          </div>
        </div>

        {/* Jump back in */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="rule-strong-t pt-3">
            <span className="strap">Jump back in</span>
          </div>
          <div className="mt-1">
            {JUMP_BACK_IN.map((entry, i) => {
              const game = GAMES[entry.gameId];
              const peek = peeks[`${entry.gameId}:${entry.date}`];
              const filled = peek?.filled ?? entry.filled ?? 0;
              const started = filled > 0;

              return (
                <div
                  key={`${entry.gameId}:${entry.date}`}
                  className="flex items-center gap-3.5 py-3.5"
                  style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}
                >
                  <Swatch size={44}>{dayOfMonth(entry.date)}</Swatch>
                  <div className="min-w-0 flex-1">
                    <div className="display truncate" style={{ fontSize: 16 }}>
                      {rowLabel(entry.date, today, game.shortTitle)}
                    </div>
                    <div
                      style={{
                        marginTop: 3,
                        fontFamily: "var(--font-ui)",
                        fontSize: 12,
                        color: "var(--color-ink-2)",
                      }}
                    >
                      {started
                        ? `Unfinished · ${filled} of ${game.progress.total} ${game.progress.unit}`
                        : "Not started"}
                    </div>
                  </div>
                  <Link
                    href={`/games/${entry.gameId}/${entry.date}`}
                    className="btn btn-outline shrink-0"
                    style={{ height: 34, padding: "0 16px", fontSize: 12 }}
                  >
                    {started ? "Resume" : "Play"}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-7 px-5 lg:hidden">
          <AdSlot width={300} height={250} note="below the calendar" fullWidth />
        </div>
      </div>

      <aside className="hidden lg:flex lg:flex-col lg:gap-7">
        <AdSlot width={300} height={600} />
        <Newsletter />
      </aside>
    </div>
  );
}

/**
 * "Yesterday's Beehive" / "Friday's Beehive" / "Aug 14 Crossword". A weekday
 * name only identifies a date inside the last week — past that it stops being a
 * label and starts being ambiguous, so the date itself takes over.
 */
function rowLabel(date: PuzzleDate, today: PuzzleDate, game: string): string {
  const age = daysBetween(date, today);
  if (age === 1) return `Yesterday's ${game}`;
  if (age > 1 && age < 7) return `${formatWeekday(date)}'s ${game}`;
  return `${formatShortDate(date)} ${game}`;
}
