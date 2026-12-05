"use client";

import { useState } from "react";
import Link from "next/link";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import Bullet from "@/components/ui/Bullet";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import { PageLayout } from "@/components/chrome/AppShell";
import { GAMES, gameList } from "@/lib/games/registry";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";
import type { Board, Leaderboard } from "@/lib/leaderboard";

/**
 * The public stats page: how the section is doing today, and who's on top —
 * today's fastest per game, the longest running streaks, and the most solved
 * this month. The reader's own record is on /you.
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
          <div className="flex items-center justify-between gap-4 bg-tint" style={{ padding: "14px 16px" }}>
            <p className="deck" style={{ fontSize: 14 }}>
              Sign in and your solves count toward the boards.
            </p>
            <Link
              href="/sign-in?next=/stats"
              className="btn btn-primary shrink-0"
              style={{ height: 36, padding: "0 16px", fontSize: 12 }}
            >
              Sign in
            </Link>
          </div>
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

function BoardList({
  board,
  format,
  empty,
}: {
  board: Board;
  format: (value: number) => string;
  empty: React.ReactNode;
}) {
  if (board.top.length === 0) {
    return (
      <p className="deck mt-4" style={{ fontSize: 14 }}>
        {empty}
      </p>
    );
  }

  return (
    <ol className="mt-1">
      {board.top.map((row, i) => (
        <Row key={`${row.rank}-${row.name}-${i}`} row={row} format={format} first={i === 0} />
      ))}
      {board.you && (
        <>
          <li
            aria-hidden
            className="text-center"
            style={{ borderTop: "1px solid var(--hair)", padding: "2px 0", color: "var(--color-mute)" }}
          >
            &middot;&middot;&middot;
          </li>
          <Row row={board.you} format={format} />
        </>
      )}
    </ol>
  );
}

function Row({
  row,
  format,
  first = false,
}: {
  row: Board["top"][number];
  format: (value: number) => string;
  first?: boolean;
}) {
  return (
    <li
      className="flex items-baseline gap-3"
      style={{
        // The reader's row is a yellow band that bleeds 10px past the column.
        padding: row.you ? "11px 10px" : "11px 0",
        margin: row.you ? "0 -10px" : undefined,
        borderTop: first || row.you ? undefined : "1px solid var(--hair)",
        background: row.you ? "var(--color-accent)" : undefined,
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
        {row.you && (
          <span style={{ fontFamily: "var(--font-ui)", fontSize: 11, fontWeight: 600, marginLeft: 6 }}>
            (you)
          </span>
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
