"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, HelpCircle, MoreHorizontal } from "lucide-react";
import AdSlot from "@/components/ui/AdSlot";
import Newsletter from "@/components/ui/Newsletter";
import { useHelp } from "@/components/providers/AppProviders";
import { usePlay, useElapsedMs } from "@/lib/games/playStore";
import { formatClock } from "@/lib/games/format";
import { addDays, formatShortDate, type PuzzleDate } from "@/lib/games/date";
import type { GameConfig } from "@/lib/games/registry";
import type { PlaceholderBoardState, PlaceholderMove } from "@/lib/games/rules";
import { BOARDS } from "./boards";
import UpNext from "./UpNext";
import ResultsCard from "./ResultsCard";

/**
 * `1a` play and `1b` desktop play — the same canvas and the same controls, with
 * the mobile nav bar and progress strip replaced by a title row and two ad
 * rails at ≥1024px.
 *
 * Results replace play in place, on the same URL, which is what the mock's
 * hub → play → results flow describes.
 */
export default function PlayScreen({
  config,
  date,
  today,
  isToday,
}: {
  config: GameConfig;
  date: PuzzleDate;
  today: PuzzleDate;
  isToday: boolean;
}) {
  const status = usePlay<PlaceholderBoardState, PlaceholderMove, string>((s) => s.status);
  const board = usePlay<PlaceholderBoardState, PlaceholderMove, PlaceholderBoardState>(
    (s) => s.board,
  );
  const play = usePlay<PlaceholderBoardState, PlaceholderMove, (m: PlaceholderMove) => void>(
    (s) => s.play,
  );
  const reset = usePlay<PlaceholderBoardState, PlaceholderMove, () => void>((s) => s.reset);
  const elapsedMs = useElapsedMs();
  const { openHelp } = useHelp();

  const submit = useCallback(() => play({ kind: "advance" }), [play]);
  const shuffle = useCallback(() => play({ kind: "shuffle" }), [play]);

  // Desktop keyboard: Return submits, Space shuffles. Guarded so the rail's
  // newsletter input still behaves like an input.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;

      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === " ") {
        e.preventDefault();
        shuffle();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [submit, shuffle]);

  if (status === "won" || status === "lost") {
    return (
      <ResultsCard
        config={config}
        date={date}
        today={today}
        isToday={isToday}
        onReplay={reset}
      />
    );
  }

  const Board = BOARDS[config.id];
  const progress = `${board.filled} / ${board.total} ${config.progress.unit}`;

  return (
    <>
      {/* --- Mobile ------------------------------------------------------- */}
      <div className="mx-auto w-full max-w-[520px] pb-10 lg:hidden">
        <MobileNav config={config} date={date} onReset={reset} />

        <div
          className="hair-b flex items-center justify-between bg-tint"
          style={{
            padding: "10px 20px",
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--color-ink-2)",
          }}
        >
          <span>{progress}</span>
          <span>{formatClock(elapsedMs)}</span>
        </div>

        <Board config={config} />

        <div className="flex gap-2.5 px-4">
          <button
            type="button"
            onClick={shuffle}
            className="btn btn-outline flex-1"
            style={{ height: 50 }}
          >
            Shuffle
          </button>
          <button
            type="button"
            onClick={submit}
            className="btn btn-primary flex-1"
            style={{ height: 50 }}
          >
            Submit
          </button>
          <button
            type="button"
            onClick={() => openHelp(config.id)}
            aria-label="How to play"
            className="btn btn-accent shrink-0"
            style={{ width: 50, height: 50, fontSize: 18 }}
          >
            ?
          </button>
        </div>

        <p
          className="mt-4 px-6 text-center"
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: 12,
            color: "var(--color-mute)",
          }}
        >
          No ads during play. The next slot appears on the results card.
        </p>
      </div>

      {/* --- Desktop ------------------------------------------------------ */}
      <div
        className="mx-auto hidden max-w-[1280px] items-start gap-7 lg:grid"
        style={{ gridTemplateColumns: "300px 1fr 300px", padding: 28 }}
      >
        <aside>
          <AdSlot width={300} height={600} />
        </aside>

        <section>
          <div className="rule-strong flex items-end justify-between gap-4 pb-2">
            <h1 className="display dot" style={{ fontSize: 30, lineHeight: 1.05 }}>
              {config.title}
            </h1>
            <span
              className="shrink-0 pb-1"
              style={{
                fontFamily: "var(--font-ui)",
                fontWeight: 600,
                fontSize: 11,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-ink-2)",
              }}
            >
              {progress}
              <span style={{ color: "var(--color-accent)", padding: "0 6px" }}>•</span>
              {formatClock(elapsedMs)}
            </span>
          </div>

          <div className="py-7">
            <Board config={config} />
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={shuffle}
              className="btn btn-outline"
              style={{ height: 46, padding: "0 26px" }}
            >
              Shuffle
            </button>
            <button
              type="button"
              onClick={submit}
              className="btn btn-primary"
              style={{ height: 46, padding: "0 34px" }}
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => openHelp(config.id)}
              className="btn btn-accent"
              style={{ height: 46, padding: "0 26px" }}
            >
              How to play
            </button>
          </div>

          <div
            className="hair-t mt-7 flex items-start justify-between gap-8 pt-4"
            style={{
              fontFamily: "var(--font-text)",
              fontSize: 13,
              color: "var(--color-ink-2)",
            }}
          >
            <span>Keyboard: type to enter, Return to submit, Space to shuffle</span>
            <Link
              href={`/games/${config.id}/${addDays(date, -1)}`}
              className="shrink-0 hover:text-true hover:underline"
            >
              Yesterday&rsquo;s answers
            </Link>
          </div>
        </section>

        <aside className="flex flex-col gap-7">
          <UpNext today={today} exclude={config.id} />
          <AdSlot width={300} height={250} />
          <Newsletter />
        </aside>
      </div>
    </>
  );
}

/**
 * The mobile play nav bar: back out to the hub, a two-line centred title, and
 * the two icon affordances. "More" carries the actions the desktop view puts in
 * its footer hint row, so neither control is decorative.
 */
function MobileNav({
  config,
  date,
  onReset,
}: {
  config: GameConfig;
  date: PuzzleDate;
  onReset(): void;
}) {
  const { openHelp } = useHelp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="hair-b relative flex items-center bg-paper" style={{ padding: "10px 16px" }}>
      <Link href="/" aria-label="Back to games" className="text-ink">
        <ChevronLeft size={22} strokeWidth={1.7} />
      </Link>

      <div className="flex-1 text-center">
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 9.5,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "var(--color-ink-2)",
          }}
        >
          {config.title}
        </div>
        <div className="display dot" style={{ fontSize: 15, lineHeight: 1.2 }}>
          {formatShortDate(date)}
        </div>
      </div>

      <div className="flex items-center" style={{ gap: 14 }}>
        <button
          type="button"
          onClick={() => openHelp(config.id)}
          aria-label="How to play"
          className="text-ink"
        >
          <HelpCircle size={20} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="More"
          aria-expanded={menuOpen}
          className="text-ink"
        >
          <MoreHorizontal size={20} strokeWidth={1.7} />
        </button>
      </div>

      {menuOpen && (
        <div
          className="anim-fade absolute right-4 top-full z-40 w-56 bg-paper"
          style={{ border: "1px solid var(--hair-14)", boxShadow: "var(--shadow-3)" }}
        >
          <Link
            href={`/games/${config.id}/${addDays(date, -1)}`}
            className="row-hover hair-b block px-4 py-3"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => setMenuOpen(false)}
          >
            Yesterday&rsquo;s answers
          </Link>
          <Link
            href="/archive"
            className="row-hover hair-b block px-4 py-3"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => setMenuOpen(false)}
          >
            All {config.title} puzzles
          </Link>
          <button
            type="button"
            className="row-hover block w-full px-4 py-3 text-left"
            style={{ fontFamily: "var(--font-text)", fontSize: 14 }}
            onClick={() => {
              onReset();
              setMenuOpen(false);
            }}
          >
            Start over
          </button>
        </div>
      )}
    </div>
  );
}
