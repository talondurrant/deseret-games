"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import Bullet from "@/components/ui/Bullet";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import { PageLayout } from "@/components/chrome/AppShell";
import { GAMES, gameList } from "@/lib/games/registry";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, startOfMonth, type PuzzleDate } from "@/lib/games/date";
import { useAggregateStats, useAllHistories } from "@/lib/games/record";
import type { Board, Leaderboard } from "@/lib/leaderboard";

/**
 * The public stats page: how the section is doing today, and who's on top —
 * today's fastest per game, the longest running streaks, and the most solved
 * this month. The reader's own record is on /you.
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
  const games = gameList();
  const [gameId, setGameId] = useState(games[0].id);
  const game = board.games.find((g) => g.gameId === gameId)!;
  const month = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long" }).format(
    new Date(`${today}T12:00:00Z`),
  );
  const topStreak = board.streaks.top[0]?.value ?? 0;
  const guest = useGuestRecord(today, signedIn);
  const guestFastest = guest?.fastest[gameId] ?? null;

  return (
    <PageLayout>
      <div className="px-5 pt-4 lg:px-0 lg:pt-0">
        <SectionHead title="Stats" meta={formatShortDate(today)} />
      </div>

      {/* Section totals */}
      <div className="hairgrid mt-4 grid-cols-2 lg:grid-cols-4">
        {[
          [String(board.readersToday), "Readers today"],
          [String(board.solvedToday), "Puzzles solved"],
          [
            board.playedToday ? `${Math.round((board.solvedToday / board.playedToday) * 100)}%` : "—",
            "Solve rate",
          ],
          [topStreak ? String(topStreak) : "—", "Longest streak"],
        ].map(([value, label]) => (
          <div key={label} className="text-center" style={{ padding: "14px 4px 16px" }}>
            <div className="display" style={{ fontSize: 30, lineHeight: 1 }}>
              {value}
            </div>
            <div className="kpi-label">{label}</div>
          </div>
        ))}
      </div>

      {!signedIn && (
        <div className="mt-6 px-5 lg:px-0">
          <GuestPrompt streak={guest?.streak ?? 0} played={guest?.played ?? 0} />
        </div>
      )}

      {/* Today's fastest, one game at a time */}
      <section className="mt-7 px-5 lg:px-0">
        <div className="rule-strong-t flex items-baseline justify-between gap-4 pt-3">
          <span className="strap">Today&rsquo;s fastest</span>
          <span style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, color: "var(--color-ink-2)" }}>
            {game.players === 0 ? (
              "No one yet"
            ) : (
              <>
                {game.players} played
                {game.averageMs !== null && (
                  <>
                    <Bullet />
                    avg {formatShortClock(game.averageMs)}
                  </>
                )}
              </>
            )}
          </span>
        </div>

        {games.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {games.map((g) => {
              const active = g.id === gameId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGameId(g.id)}
                  aria-pressed={active}
                  className="btn shrink-0"
                  style={{
                    height: 34,
                    padding: "0 14px",
                    fontSize: 11.5,
                    background: active ? "var(--color-ink)" : "var(--color-paper)",
                    color: active ? "var(--color-paper)" : "var(--color-ink)",
                    border: active ? "1px solid var(--color-ink)" : "1px solid rgba(0,0,0,.2)",
                  }}
                >
                  {g.shortTitle}
                </button>
              );
            })}
          </div>
        )}

        <BoardList
          board={game.fastest}
          format={formatShortClock}
          guest={guestFastest !== null ? { value: guestFastest, lowerIsBetter: true } : null}
          empty={
            <>
              No one has solved today&rsquo;s {GAMES[gameId].shortTitle} yet.{" "}
              <Link href={`/games/${gameId}`} className="underline">
                Be the first
              </Link>
            </>
          }
        />
      </section>

      {/* Streaks and volume, side by side on desktop */}
      <div className="mt-7 grid gap-7 px-5 lg:grid-cols-2 lg:px-0">
        <section>
          <div className="rule-strong-t pt-3">
            <span className="strap">Longest streaks</span>
          </div>
          <BoardList
            board={board.streaks}
            format={(n) => `${n} ${n === 1 ? "day" : "days"}`}
            guest={guest?.streak ? { value: guest.streak, lowerIsBetter: false } : null}
            empty="No streaks running yet."
          />
        </section>
        <section>
          <div className="rule-strong-t pt-3">
            <span className="strap">Most solved in {month}</span>
          </div>
          <BoardList
            board={board.mostSolved}
            format={(n) => `${n} ${n === 1 ? "puzzle" : "puzzles"}`}
            guest={guest?.monthSolved ? { value: guest.monthSolved, lowerIsBetter: false } : null}
            empty={`Nothing solved in ${month} yet.`}
          />
        </section>
      </div>

      {/* Mobile has no rail: the subscribe ask and the ad close the column. */}
      <div className="mt-7 flex flex-col gap-7 px-5 lg:hidden">
        <SubscribePrompt />
        <AdSlot width={300} height={250} note="below the boards" fullWidth />
      </div>
    </PageLayout>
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
  empty,
}: {
  board: Board;
  format: (value: number) => string;
  /** A guest's local result, slotted in where it would rank. */
  guest?: GuestScore | null;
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
  return (
    <ol className="mt-1">
      {rows.map((row, i) => (
        <Row key={`${row.rank}-${row.name}-${i}`} row={row} format={format} first={i === 0} />
      ))}
      {below && (
        <>
          <li
            aria-hidden
            className="text-center"
            style={{ borderTop: "1px solid var(--hair)", padding: "2px 0", color: "var(--color-mute)" }}
          >
            &middot;&middot;&middot;
          </li>
          <Row row={below} format={format} />
        </>
      )}
    </ol>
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

/**
 * What a guest's local record would put on the boards: today's solve time per
 * game, their running streak, and this month's solves. Null for a signed-in
 * reader, whose results are on the boards for real.
 */
function useGuestRecord(today: PuzzleDate, signedIn: boolean) {
  const histories = useAllHistories();
  const { currentStreak } = useAggregateStats(today);

  return useMemo(() => {
    if (signedIn) return null;
    const monthStart = startOfMonth(today);
    const fastest: Record<string, number> = {};
    let monthSolved = 0;
    let played = 0;
    for (const [gameId, { history }] of Object.entries(histories)) {
      for (const [date, record] of Object.entries(history)) {
        played += 1;
        if (record.won && date >= monthStart && date <= today) monthSolved += 1;
      }
      if (history[today]?.won) fastest[gameId] = history[today].elapsedMs;
    }
    return { fastest, streak: currentStreak, monthSolved, played };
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
