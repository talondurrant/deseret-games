"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import { GameMark } from "@/components/ui/GameArt";
import { PageLayout } from "@/components/chrome/AppShell";
import { GAMES, gameList, gamesOn } from "@/lib/games/registry";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, startOfMonth, type PuzzleDate } from "@/lib/games/date";
import { streaks } from "@/lib/games/stats";
import { useAggregateStats, useAllHistories } from "@/lib/games/record";
import type { Board, GameBoards, Leaderboard } from "@/lib/leaderboard";

/**
 * The public stats page. The section's day and the all-games streak board
 * lead; below them each game gets three boards of its own — today's fastest,
 * its streaks, this month's solves — behind a row of tabs.
 * The reader always has a row of their own on every board: in place when
 * they make the top, below a break that counts the readers between when they
 * don't, and unranked when they have no score to put up.
 *
 * Guests never reach the boards — their results live only in this browser —
 * so for them the page shows where those results *would* rank, marked as not
 * saved, alongside the ask to sign up. Signing up uploads that local history
 * (see `AccountSync`), so the streak they see here is the one they keep.
 */
export default function StatsScreen({
  today,
  board,
  signedIn,
}: {
  today: PuzzleDate;
  board: Leaderboard;
  signedIn: boolean;
}) {
  const month = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long" }).format(
    new Date(`${today}T12:00:00Z`),
  );
  const topStreak = board.streaks.top[0]?.value ?? 0;
  const guest = useGuestRecord(today, signedIn);
  // A guest's own rows wait for their local record to load, so they don't
  // flash "unranked" first.
  const showSelf = signedIn || guest !== null;
  const gameCount = gamesOn(today).length;

  return (
    <PageLayout>
      <div className="px-5 pt-4 lg:px-0 lg:pt-0">
        <SectionHead title="Stats" meta={formatShortDate(today)} />
      </div>

      {/* Deseret Games overall: every game combined */}
      <div className="hairgrid mt-4 grid-cols-2 lg:grid-cols-4">
        <Kpi value={String(board.readersToday)} label="Readers today" />
        <Kpi value={String(board.solvedToday)} label="Puzzles solved" />
        <Kpi value={percent(board.solvedToday, board.playedToday)} label="Solve rate" />
        <Kpi value={topStreak ? String(topStreak) : "—"} label="Longest streak" />
      </div>

      <div className="mt-7 px-5 lg:px-0">
        <BoardSection title="Longest streaks" meta={`All ${gameCount} games, every day`}>
          <BoardList
            board={board.streaks}
            format={days}
            guest={guest?.streak ? { value: guest.streak, lowerIsBetter: false } : null}
            unranked={showSelf ? "No streak running" : null}
            empty="No streaks running yet."
          />
        </BoardSection>
      </div>

      {!signedIn && (
        <div className="mt-7 px-5 lg:px-0">
          <GuestPrompt streak={guest?.streak ?? 0} played={guest?.played ?? 0} />
        </div>
      )}

      <ByGame games={board.games} month={month} guest={guest} showSelf={showSelf} />

      {/* Mobile has no rail: the subscribe ask and the ad close the column. */}
      <div className="mt-7 flex flex-col gap-7 px-5 lg:hidden">
        <SubscribePrompt />
        <AdSlot width={300} height={250} note="below the boards" fullWidth />
      </div>
    </PageLayout>
  );
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const puzzles = (n: number) => `${n} ${n === 1 ? "puzzle" : "puzzles"}`;
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center" style={{ padding: "14px 4px 16px" }}>
      <div className="display" style={{ fontSize: 30, lineHeight: 1 }}>
        {value}
      </div>
      <div className="kpi-label">{label}</div>
    </div>
  );
}

function BoardSection({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="rule-strong-t flex items-baseline justify-between gap-4 pt-3">
        <span className="strap">{title}</span>
        {meta && (
          <span style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, color: "var(--color-ink-2)" }}>
            {meta}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Each game's boards behind a row of tabs: the game's mark over its name, so
 * the row reads as a switch between games rather than a set of filters.
 */
function ByGame({
  games,
  month,
  guest,
  showSelf,
}: {
  games: GameBoards[];
  month: string;
  guest: GuestRecord | null;
  showSelf: boolean;
}) {
  const order = gameList();
  const [gameId, setGameId] = useState(order[0].id);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const game = games.find((g) => g.gameId === gameId)!;
  const config = GAMES[gameId];
  const fastest = guest?.fastest[gameId] ?? null;
  const streak = guest?.streaks[gameId] ?? 0;
  const solved = guest?.monthByGame[gameId] ?? 0;

  // Arrow keys move along the tabs, as in any tab list.
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + order.length) % order.length;
    setGameId(order[next].id);
    tabs.current[next]?.focus();
  };

  return (
    <section className="rule-strong-t mx-5 mt-10 pt-4 lg:mx-0">

      <div
        role="tablist"
        aria-label="Game"
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${order.length}, minmax(0, 1fr))`,
          borderBottom: "1px solid var(--hair-22)",
        }}
      >
        {order.map((g, i) => {
          const active = g.id === gameId;
          return (
            <button
              key={g.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`stats-tab-${g.id}`}
              aria-selected={active}
              aria-controls="stats-game-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setGameId(g.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="group flex flex-col items-center gap-1.5"
              style={{
                padding: "10px 4px 9px",
                marginBottom: -1,
                cursor: "pointer",
                background: active ? "var(--color-tint)" : "transparent",
                borderBottom: `3px solid ${active ? "var(--color-ink)" : "transparent"}`,
              }}
            >
              <GameMark
                gameId={g.id}
                size={36}
                className={active ? "" : "opacity-50 transition-opacity group-hover:opacity-100"}
              />
              <span
                style={{
                  fontFamily: "var(--font-ui)",
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--color-true)" : "var(--color-ink-2)",
                }}
              >
                {g.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="stats-game-panel" aria-labelledby={`stats-tab-${gameId}`}>
        <div className="mt-6">
          <BoardSection title={`Today’s fastest ${config.shortTitle}`}>
            <BoardList
              board={game.fastest}
              format={formatShortClock}
              guest={fastest !== null ? { value: fastest, lowerIsBetter: true } : null}
              unranked={showSelf ? "Not solved today" : null}
              empty={
                <>
                  No one has solved today&rsquo;s {config.shortTitle} yet.{" "}
                  <Link href={`/games/${gameId}`} className="underline">
                    Be the first
                  </Link>
                </>
              }
            />
          </BoardSection>
        </div>

        <div className="mt-7 grid gap-7 lg:grid-cols-2">
          <BoardSection title={`Longest ${config.shortTitle} streaks`}>
            <BoardList
              board={game.streaks}
              format={days}
              guest={streak ? { value: streak, lowerIsBetter: false } : null}
              unranked={showSelf ? "No streak running" : null}
              empty={`No ${config.shortTitle} streaks running yet.`}
            />
          </BoardSection>
          <BoardSection title={`Most solved in ${month}`}>
            <BoardList
              board={game.mostSolved}
              format={puzzles}
              guest={solved ? { value: solved, lowerIsBetter: false } : null}
              unranked={showSelf ? `None in ${month}` : null}
              empty={`No ${config.shortTitle} solved in ${month} yet.`}
            />
          </BoardSection>
        </div>
      </div>
    </section>
  );
}

interface GuestScore {
  value: number;
  lowerIsBetter: boolean;
}

function BoardList({
  board,
  format,
  guest,
  unranked,
  empty,
}: {
  board: Board;
  format: (value: number) => string;
  /** A guest's local result, slotted in where it would rank. */
  guest?: GuestScore | null;
  /**
   * What the reader's row says when they have no score on this board; null
   * hides that row (while a guest's record is still loading).
   */
  unranked: string | null;
  empty: React.ReactNode;
}) {
  const { rows, outside } = useMemo(() => placeGuest(board, guest ?? null), [board, guest]);

  if (rows.length === 0 && !outside) {
    return (
      <p className="deck mt-4" style={{ fontSize: 14 }}>
        {empty}
      </p>
    );
  }

  const below = outside ?? board.you;
  const listed = rows.some((r) => r.you) || below !== null;
  // Readers ranked between the last row shown and the reader's own.
  const between = below ? Math.max(0, below.rank - 1 - rows.length) : 0;

  return (
    <ol className="mt-1">
      {rows.map((row, i) => (
        <Row key={`${row.rank}-${row.name}-${i}`} row={row} format={format} first={i === 0} />
      ))}
      {below && (
        <>
          <Gap label={between > 0 ? `${between} more ${between === 1 ? "reader" : "readers"}` : null} />
          <Row row={below} format={format} />
        </>
      )}
      {!listed && unranked !== null && (
        <>
          <Gap label={null} />
          <UnrankedRow text={unranked} />
        </>
      )}
    </ol>
  );
}

/**
 * The break between the top of a board and the reader's own row, so a reader
 * ranked 40th never reads as 11th: it says how many readers sit in between.
 */
function Gap({ label }: { label: string | null }) {
  return (
    <li
      className="flex items-center gap-3"
      style={{
        borderTop: "1px solid var(--hair)",
        padding: "6px 0",
        fontFamily: "var(--font-ui)",
        fontSize: 11.5,
        fontWeight: 600,
        color: "var(--color-ink-2)",
      }}
    >
      <span aria-hidden className="flex-1" style={{ borderTop: "1px dashed var(--hair-22)" }} />
      <span>{label ? <>&middot;&middot;&middot; {label} &middot;&middot;&middot;</> : <span aria-hidden>&middot;&middot;&middot;</span>}</span>
      <span aria-hidden className="flex-1" style={{ borderTop: "1px dashed var(--hair-22)" }} />
    </li>
  );
}

/** The reader's row on a board they have no score on yet. */
function UnrankedRow({ text }: { text: string }) {
  return (
    <li
      className="bg-tint flex items-baseline gap-3"
      style={{ padding: "11px 10px", margin: "0 -10px" }}
    >
      <span
        className="shrink-0 text-right"
        aria-label="Not ranked"
        style={{ width: 24, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 12, color: "var(--color-mute)" }}
      >
        &mdash;
      </span>
      <span className="min-w-0 flex-1 truncate" style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
        You
      </span>
      <span
        className="shrink-0"
        style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "var(--color-ink-2)" }}
      >
        {text}
      </span>
    </li>
  );
}

type DisplayRow = Board["top"][number] & { guest?: boolean };

/**
 * Competition ranking with one more entrant: rows the guest beats drop a
 * rank, ties share it. Inside the top the guest is spliced in; below it they
 * get their own row after the break, like a signed-in reader's.
 */
function placeGuest(
  board: Board,
  guest: GuestScore | null,
): { rows: DisplayRow[]; outside: DisplayRow | null } {
  if (!guest) return { rows: board.top, outside: null };
  const beats = (a: number, b: number) => (guest.lowerIsBetter ? a < b : a > b);

  const rank = board.scores.filter((v) => beats(v, guest.value)).length + 1;
  const row: DisplayRow = { rank, name: "You", value: guest.value, you: true, guest: true };
  const rows: DisplayRow[] = board.top.map((r) =>
    beats(guest.value, r.value) ? { ...r, rank: r.rank + 1 } : r,
  );

  const at = rows.findIndex((r) => beats(guest.value, r.value));
  if (at !== -1) {
    rows.splice(at, 0, row);
    return { rows, outside: null };
  }
  // Behind everyone shown: next in line if the board is short, else below the break.
  if (board.scores.length === board.top.length) return { rows: [...rows, row], outside: null };
  return { rows, outside: row };
}

function Row({
  row,
  format,
  first = false,
}: {
  row: DisplayRow;
  format: (value: number) => string;
  first?: boolean;
}) {
  return (
    <li
      className="flex items-baseline gap-3"
      style={{
        // The reader's row is a yellow band that bleeds 10px past the column;
        // a guest's is outlined instead, since it isn't really on the board.
        padding: row.you ? "11px 10px" : "11px 0",
        margin: row.you ? "0 -10px" : undefined,
        borderTop: first || row.you ? undefined : "1px solid var(--hair)",
        background: row.guest ? "rgba(255,210,23,.22)" : row.you ? "var(--color-accent)" : undefined,
        outline: row.guest ? "1.5px dashed var(--color-ink)" : undefined,
        outlineOffset: -1.5,
      }}
    >
      <span
        className="shrink-0 text-right"
        style={{
          width: 24,
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 12,
          color: row.you ? "var(--color-ink)" : "var(--color-ink-2)",
        }}
      >
        {row.rank}
      </span>
      <span className="min-w-0 flex-1 truncate" style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
        {row.name}
        {row.guest ? (
          <Link
            href="/sign-up?next=/stats"
            className="underline"
            style={{ fontFamily: "var(--font-ui)", fontSize: 11, fontWeight: 600, marginLeft: 8 }}
          >
            Not saved &middot; Sign up
          </Link>
        ) : (
          row.you && (
            <span style={{ fontFamily: "var(--font-ui)", fontSize: 11, fontWeight: 600, marginLeft: 6 }}>
              (you)
            </span>
          )
        )}
      </span>
      <span
        className="shrink-0"
        style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 13, fontVariantNumeric: "tabular-nums" }}
      >
        {format(row.value)}
      </span>
    </li>
  );
}

interface GuestRecord {
  /** Today's solve time per game. */
  fastest: Record<string, number>;
  /** All-games streak. */
  streak: number;
  streaks: Record<string, number>;
  monthByGame: Record<string, number>;
  played: number;
}

/**
 * What a guest's local record would put on the boards, overall and per game.
 * Null for a signed-in reader, whose results are on the boards for real, and
 * until this browser's record has loaded.
 */
function useGuestRecord(today: PuzzleDate, signedIn: boolean): GuestRecord | null {
  const histories = useAllHistories();
  const { currentStreak } = useAggregateStats(today);

  return useMemo(() => {
    if (signedIn) return null;
    if (!Object.values(histories).every((h) => h.hydrated)) return null;
    const monthStart = startOfMonth(today);
    const record: GuestRecord = {
      fastest: {},
      streak: currentStreak,
      streaks: {},
      monthByGame: {},
      played: 0,
    };
    for (const [gameId, { history }] of Object.entries(histories)) {
      const wins = new Set<PuzzleDate>();
      let month = 0;
      for (const [date, day] of Object.entries(history)) {
        record.played += 1;
        if (!day.won) continue;
        wins.add(date);
        if (date >= monthStart && date <= today) month += 1;
      }
      record.monthByGame[gameId] = month;
      record.streaks[gameId] = streaks(wins, today).current;
      if (history[today]?.won) record.fastest[gameId] = history[today].elapsedMs;
    }
    return record;
  }, [histories, currentStreak, signedIn, today]);
}

/**
 * The ask, written from what the guest has actually done on this device —
 * a streak is a much better reason to sign up than "create an account".
 */
function GuestPrompt({ streak, played }: { streak: number; played: number }) {
  const hed =
    streak > 1
      ? `You’re on a ${streak}-day streak — on this device only.`
      : played > 0
        ? "Your results are only saved on this device."
        : "Get your name on the boards.";
  const deck =
    played > 0
      ? "Sign up free to save your streak and every result, put your name on these boards, and pick up on any device. Everything you’ve played here comes with you."
      : "Sign up free and your solve times and streak count toward the boards — and follow you to any device.";

  return (
    <div className="bg-tint" style={{ padding: "18px 18px 18px", borderLeft: "4px solid var(--color-accent)" }}>
      <p className="display" style={{ fontSize: 20, lineHeight: 1.2 }}>
        {hed}
      </p>
      <p className="deck" style={{ marginTop: 6, fontSize: 14 }}>
        {deck}
      </p>
      <div className="mt-4 flex items-center gap-4">
        <Link href="/sign-up?next=/stats" className="btn btn-primary" style={{ height: 40, padding: "0 20px", fontSize: 13 }}>
          Sign up to save it
        </Link>
        <Link href="/sign-in?next=/stats" className="link-meta" style={{ fontSize: 13 }}>
          I have an account
        </Link>
      </div>
    </div>
  );
}
