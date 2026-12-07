import "server-only";
import { sql } from "drizzle-orm";
import { db, hasDatabase } from "@/db";
import { GAMES, gameList, gamesOn } from "@/lib/games/registry";
import { addDays, daysBetween, startOfMonth, type PuzzleDate } from "@/lib/games/date";
import { DEMO_HISTORY } from "@/lib/games/seed";
import { streaks, sweptDays, type Histories } from "@/lib/games/stats";

/**
 * The public stats page: everyone's results, ranked. Only signed-in readers'
 * results reach the database, so guests never appear. Names are shown as
 * "First L." — never an email, never a full surname.
 *
 * With the demo flag on, a cast of fixture readers is mixed in so the boards
 * have some weight in a walkthrough; real readers rank among them.
 */

export interface BoardRow {
  rank: number;
  name: string;
  value: number;
  you: boolean;
}

export interface Board {
  top: BoardRow[];
  /** The reader's own row when they're ranked but outside the top. */
  you: BoardRow | null;
  /**
   * Every ranked value, best first. Names stay on the server; this is only so
   * a guest's local results can be slotted in where they would rank.
   */
  scores: number[];
}

/** One game's boards: today's fastest, its own streaks, and this month's solves. */
export interface GameBoards {
  gameId: string;
  players: number;
  solved: number;
  averageMs: number | null;
  fastest: Board;
  /** Consecutive days this game was solved. */
  streaks: Board;
  /** This game solved, this month. */
  mostSolved: Board;
}

/** Deseret Games as a whole, every game combined. */
export interface Leaderboard {
  readersToday: number;
  solvedToday: number;
  playedToday: number;
  /** Consecutive days with every game solved. */
  streaks: Board;
  games: GameBoards[];
}

/** Rows on the headline boards; a game's streak and volume boards show fewer. */
const TOP = 10;
const TOP_SHORT = 5;
/** How far back streaks look. A run longer than this is capped at it. */
const WINDOW_DAYS = 400;

interface Row {
  userId: string;
  name: string;
  gameId: string;
  date: PuzzleDate;
  won: boolean;
  elapsedMs: number;
}

export async function leaderboard(today: PuzzleDate, readerId: string | null): Promise<Leaderboard> {
  const rows = [...(await realRows(today)), ...(DEMO_HISTORY ? demoRows(today) : [])].filter(
    (r) => GAMES[r.gameId],
  );
  const names = new Map(rows.map((r) => [r.userId, r.name]));
  const todays = rows.filter((r) => r.date === today);
  const monthStart = startOfMonth(today);
  const fastestFirst = (a: number, b: number) => a - b;
  const mostFirst = (a: number, b: number) => b - a;
  const board = (
    entries: Array<{ userId: string; value: number }>,
    order: (a: number, b: number) => number,
    limit: number,
  ) => rank(entries, order, names, readerId, limit);

  // Every reader's wins, as the same histories the client computes streaks from.
  const byUser = new Map<string, Histories>();
  for (const r of rows) {
    if (!r.won) continue;
    const histories = byUser.get(r.userId) ?? {};
    byUser.set(r.userId, histories);
    (histories[r.gameId] ??= {})[r.date] = { won: true, elapsedMs: r.elapsedMs, moveCount: 0 };
  }

  const games = gameList().map(({ id }): GameBoards => {
    const played = todays.filter((r) => r.gameId === id);
    const wins = played.filter((r) => r.won);
    const runs = [...byUser].map(([userId, histories]) => ({
      userId,
      value: streaks(new Set(Object.keys(histories[id] ?? {})), today).current,
    }));
    const monthly = count(rows.filter((r) => r.gameId === id && r.won && r.date >= monthStart));
    return {
      gameId: id,
      players: played.length,
      solved: wins.length,
      averageMs: wins.length
        ? Math.round(wins.reduce((sum, r) => sum + r.elapsedMs, 0) / wins.length)
        : null,
      fastest: board(
        wins.map((r) => ({ userId: r.userId, value: r.elapsedMs })),
        fastestFirst,
        TOP,
      ),
      streaks: board(runs.filter((r) => r.value > 0), mostFirst, TOP_SHORT),
      mostSolved: board(monthly, mostFirst, TOP_SHORT),
    };
  });

  // Section-wide streaks: consecutive days with every game solved.
  const runs = [...byUser].map(([userId, histories]) => ({
    userId,
    value: streaks(sweptDays(histories, gamesOn), today).current,
  }));

  return {
    readersToday: new Set(todays.map((r) => r.userId)).size,
    playedToday: todays.length,
    solvedToday: todays.filter((r) => r.won).length,
    streaks: board(runs.filter((r) => r.value > 0), mostFirst, TOP),
    games,
  };
}

/** Rows per reader, as board entries. */
function count(rows: Row[]): Array<{ userId: string; value: number }> {
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.userId, (totals.get(r.userId) ?? 0) + 1);
  return [...totals].map(([userId, value]) => ({ userId, value }));
}

/** Competition ranking: ties share a rank, and the next rank skips. */
function rank(
  entries: Array<{ userId: string; value: number }>,
  order: (a: number, b: number) => number,
  names: Map<string, string>,
  readerId: string | null,
  limit: number,
): Board {
  const sorted = [...entries].sort(
    (a, b) => order(a.value, b.value) || (names.get(a.userId) ?? "").localeCompare(names.get(b.userId) ?? ""),
  );
  const ranked: Array<BoardRow & { userId: string }> = [];
  sorted.forEach((e, i) => {
    const tied = i > 0 && sorted[i - 1].value === e.value;
    ranked.push({
      userId: e.userId,
      rank: tied ? ranked[i - 1].rank : i + 1,
      name: names.get(e.userId) ?? "Reader",
      value: e.value,
      you: e.userId === readerId,
    });
  });

  const strip = ({ rank, name, value, you }: BoardRow): BoardRow => ({ rank, name, value, you });
  const top = ranked.slice(0, limit);
  const mine = ranked.find((r) => r.you);
  return {
    top: top.map(strip),
    you: mine && !top.includes(mine) ? strip(mine) : null,
    scores: ranked.map((r) => r.value),
  };
}

/** "Talon Durrant" → "Talon D." */
export function publicName(name: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Reader";
  const first = parts[0].slice(0, 20);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
}

async function realRows(today: PuzzleDate): Promise<Row[]> {
  if (!hasDatabase()) return [];
  const from = addDays(today, -WINDOW_DAYS);
  const result = await db().execute<{
    user_id: string;
    name: string | null;
    game_id: string;
    date: string;
    won: boolean;
    elapsed_ms: number;
  }>(sql`
    select r.user_id, u.name, r.game_id, to_char(r.date, 'YYYY-MM-DD') as date,
           r.won, r.elapsed_ms
    from results r
    left join neon_auth.user u on u.id::text = r.user_id
    where r.date >= ${from} and r.date <= ${today}
  `);
  return result.rows.map((r) => ({
    userId: r.user_id,
    name: publicName(r.name),
    gameId: r.game_id,
    date: r.date,
    won: r.won,
    elapsedMs: Number(r.elapsed_ms),
  }));
}

// --- Demo readers ------------------------------------------------------------

const DEMO_NAMES = [
  "Avery M.", "Brooke S.", "Caleb J.", "Dallin P.", "Eliza W.", "Finn R.", "Gracie T.",
  "Hyrum B.", "Ivy C.", "Jonah K.", "Kenzie L.", "Logan H.", "Maren A.", "Nate G.",
  "Olivia N.", "Parker D.", "Quinn F.", "Rosie V.", "Spencer Y.", "Tessa O.", "Ulises E.",
  "Violet Z.", "Wyatt I.", "Xochitl Q.", "Yara U.", "Zane M.", "Abby R.", "Ben T.",
  "Camille S.", "Derek W.", "Emma J.", "Gabe P.",
];

const DEMO_DAYS = 120;

/** A small deterministic hash → [0, 1), so the cast plays the same every load. */
function chance(...parts: Array<string | number>): number {
  let h = 2166136261;
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 2 ** 32;
}

/**
 * Each fixture reader has a skill (how fast), a habit (how often they show
 * up), and a day they started. Typical solve times are drawn per game, so a
 * real game installed later gets plausible times without editing this.
 */
function demoRows(today: PuzzleDate): Row[] {
  const rows: Row[] = [];
  const games = gameList();
  // Days since an arbitrary epoch, so "today" moves the cast forward a day at a time.
  const todayIndex = daysBetween("2026-01-01", today);

  DEMO_NAMES.forEach((name, i) => {
    const userId = `demo:${i}`;
    const skill = 0.55 + chance(name, "skill") * 1.1;
    const habit = 0.8 + chance(name, "habit") * 0.19;
    const started = 3 + Math.floor(chance(name, "start") * (DEMO_DAYS - 3));

    for (let ago = Math.min(started, DEMO_DAYS); ago >= 0; ago--) {
      const date = addDays(today, -ago);
      const day = todayIndex - ago;
      // Whole days off are what break streaks.
      if (chance(name, day, "off") > habit) continue;
      // Not everyone has got round to today yet.
      if (ago === 0 && chance(name, day, "today") > 0.7) continue;

      for (const game of games) {
        if (date < game.archiveStart) continue;
        if (chance(name, game.id, "likes") < 0.25) continue;
        if (chance(name, game.id, day) > 0.85) continue;
        const typical = 60_000 + chance(game.id, "typical") * 420_000;
        const wobble = 0.75 + chance(name, game.id, day, "t") * 0.5;
        rows.push({
          userId,
          name,
          gameId: game.id,
          date,
          won: chance(name, game.id, day, "won") < 0.92,
          elapsedMs: Math.round(typical * skill * wobble),
        });
      }
    }
  });
  return rows;
}
