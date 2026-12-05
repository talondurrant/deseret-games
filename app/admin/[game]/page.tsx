import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SectionHead from "@/components/ui/SectionHead";
import { requireAdmin } from "@/lib/auth/session";
import { puzzleStatuses } from "@/lib/admin/puzzles";
import {
  addMonths,
  currentPuzzleDate,
  dayOfMonth,
  daysInMonth,
  formatMonth,
  isPuzzleDate,
  startOfMonth,
  weekdayIndex,
  type PuzzleDate,
} from "@/lib/games/date";
import { GAMES, MODULES } from "@/lib/games/registry";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type CellState = "published" | "scheduled" | "draft" | "sample" | "empty";

const CELL: Record<CellState, { label: string; bg: string; fg: string; border: string }> = {
  published: { label: "Published", bg: "var(--color-ink)", fg: "#fff", border: "var(--color-ink)" },
  scheduled: { label: "Scheduled", bg: "var(--color-paper)", fg: "var(--color-ink)", border: "var(--color-ink)" },
  draft: { label: "Draft", bg: "var(--color-tint)", fg: "var(--color-ink)", border: "var(--hair-22)" },
  sample: { label: "Generated", bg: "var(--color-paper)", fg: "var(--color-mute)", border: "var(--hair-14)" },
  empty: { label: "Empty", bg: "var(--color-paper)", fg: "var(--color-faint)", border: "var(--hair-14)" },
};

/** One game's month: what readers get on each day, and a way into each. */
export default async function AdminGameCalendar({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  await requireAdmin();
  const { game } = await params;
  const config = GAMES[game];
  if (!config) notFound();

  const today = currentPuzzleDate();
  const { month } = await searchParams;
  const first = startOfMonth(month && isPuzzleDate(`${month}-01`) ? `${month}-01` : today);
  const days = daysInMonth(first);
  const statuses = await puzzleStatuses(game, days[0], days[days.length - 1]);
  const hasSample = Boolean(MODULES[game].samplePuzzle);

  const stateOf = (date: PuzzleDate): CellState => {
    const status = statuses[date];
    if (status === "published") return date > today ? "scheduled" : "published";
    if (status === "draft") return "draft";
    return hasSample ? "sample" : "empty";
  };

  // Monday-first grid; weekdayIndex is Sunday-based.
  const lead = (weekdayIndex(first) + 6) % 7;
  const monthParam = (d: PuzzleDate) => d.slice(0, 7);

  return (
    <>
      <div className="mb-3" style={{ fontFamily: "var(--font-ui)", fontSize: 13 }}>
        <Link href="/admin" className="link-meta">
          ← All games
        </Link>
      </div>
      <SectionHead title={config.title} size="desktop" meta={config.cadence} />

      <div className="mt-6 flex items-center justify-between">
        <Link
          href={`/admin/${game}?month=${monthParam(addMonths(first, -1))}`}
          aria-label="Previous month"
          className="p-1"
        >
          <ChevronLeft size={20} strokeWidth={1.7} />
        </Link>
        <h2 className="display" style={{ fontSize: 22 }}>
          {formatMonth(first)}
        </h2>
        <Link
          href={`/admin/${game}?month=${monthParam(addMonths(first, 1))}`}
          aria-label="Next month"
          className="p-1"
        >
          <ChevronRight size={20} strokeWidth={1.7} />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="pb-1 text-center"
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 10.5,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
            }}
          >
            {d}
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} />
        ))}
        {days.map((date) => {
          const state = stateOf(date);
          const cell = CELL[state];
          return (
            <Link
              key={date}
              href={`/admin/${game}/${date}`}
              className="flex flex-col justify-between transition-opacity hover:opacity-80"
              style={{
                minHeight: 74,
                padding: "8px 8px 7px",
                background: cell.bg,
                color: cell.fg,
                border: `1px ${state === "empty" || state === "sample" ? "dashed" : "solid"} ${cell.border}`,
                boxShadow: date === today ? "inset 0 -4px 0 var(--color-accent)" : undefined,
              }}
            >
              <span style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 14 }}>
                {dayOfMonth(date)}
              </span>
              <span
                className="hidden sm:block"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 9.5,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                {cell.label}
              </span>
            </Link>
          );
        })}
      </div>

      <div
        className="mt-5 flex flex-wrap gap-x-5 gap-y-2"
        style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--color-ink-2)" }}
      >
        {(Object.keys(CELL) as CellState[])
          .filter((s) => (hasSample ? s !== "empty" : s !== "sample"))
          .map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span
                style={{
                  width: 12,
                  height: 12,
                  background: CELL[s].bg,
                  border: `1px solid ${CELL[s].border}`,
                }}
              />
              {CELL[s].label}
            </span>
          ))}
        <span className="flex items-center gap-1.5">
          <span style={{ width: 12, height: 4, background: "var(--color-accent)" }} />
          Today
        </span>
      </div>
    </>
  );
}
