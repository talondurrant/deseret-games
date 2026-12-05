import type { GameRules, ResultSummary } from "@/lib/games/playStore";
import type { PuzzleContext } from "../types";
import { randInt, shuffle, type Rng } from "../shared/random";

/**
 * Dance — a bee's waggle dance tells you the way.
 *
 * The reader watches a short dance: K flashes, each showing the cells that
 * can't be flown through on that move. Then they fly the bee to the hive at
 * the centre of the grid, one free-form path per move, from memory. Move i
 * uses flash ((i - 1) mod K) + 1, so the dance loops. Entering a blocked cell
 * stops the bee there; entering the centre wins.
 *
 * Server-safe: no React, no browser APIs.
 *
 * ## Payload (what the admin authors)
 *
 * ```json
 * {
 *   "size": 7,
 *   "start": [0, 0],
 *   "flashes": [
 *     ["..x....", "..x....", "..xxx..", ".......", ".......", ".......", "......."],
 *     ["......."  ...7 rows ]
 *   ]
 * }
 * ```
 *
 * - `size`: odd, 5 to 11. The hive is the centre cell.
 * - `start`: `[row, col]`, zero-based, in bounds, not the centre.
 * - `flashes`: 1 to 8 flashes, each `size` strings of `size` characters,
 *   `x` for blocked and `.` for open. The centre is never blocked.
 */

// --- Types ------------------------------------------------------------------

export const MIN_SIZE = 5;
export const MAX_SIZE = 11;
export const MAX_FLASHES = 8;

export interface DancePayload {
  size: number;
  start: [number, number];
  flashes: string[][];
}

export interface DancePuzzle {
  gameId: string;
  date: string;
  edition: number;
  size: number;
  /** Start cell index (row * size + col). */
  start: number;
  /** Per flash, the sorted indices of its blocked cells. */
  flashes: number[][];
  /** Fewest flights that reach the hive. */
  par: number;
}

export interface FlightLog {
  /** The path the reader planned. */
  path: number[];
  /** Where the bee ended up. */
  stoppedAt: number;
  /** True if a blocked cell stopped the bee short. */
  blocked: boolean;
  /** Zero-based flash the flight was flown under. */
  flash: number;
}

export interface DanceBoard {
  bee: number;
  flights: number;
  replays: number;
  watched: boolean;
  won: boolean;
  log: FlightLog[];
}

export type DanceMove = { kind: "watch" } | { kind: "replay" } | { kind: "fly"; path: number[] };

// --- Grid helpers -------------------------------------------------------------

export const centreOf = (size: number) => ((size - 1) / 2) * size + (size - 1) / 2;
export const rowOf = (cell: number, size: number) => Math.floor(cell / size);
export const colOf = (cell: number, size: number) => cell % size;

export function isAdjacent(a: number, b: number, size: number): boolean {
  const dr = Math.abs(rowOf(a, size) - rowOf(b, size));
  const dc = Math.abs(colOf(a, size) - colOf(b, size));
  return dr + dc === 1;
}

export function neighbours(cell: number, size: number): number[] {
  const r = rowOf(cell, size);
  const c = colOf(cell, size);
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

/** Zero-based flash used by the next flight, given flights already flown. */
export const flashFor = (flights: number, flashCount: number) => flights % flashCount;

// --- Flight -----------------------------------------------------------------

export interface FlightOutcome {
  /** False if the path breaks the rules; nothing happens. */
  valid: boolean;
  /** Cells the bee actually enters, in order (the last is where it ends). */
  walked: number[];
  end: number;
  blocked: boolean;
  won: boolean;
  flash: number;
}

/** True if `path` is a legal plan from `bee`: adjacent steps, no revisits. */
export function isValidPath(path: readonly number[], bee: number, size: number): boolean {
  if (!Array.isArray(path) || path.length === 0) return false;
  const seen = new Set<number>([bee]);
  let prev = bee;
  for (const cell of path) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= size * size) return false;
    if (seen.has(cell) || !isAdjacent(prev, cell, size)) return false;
    seen.add(cell);
    prev = cell;
  }
  return true;
}

/**
 * Fly `path` from the bee's current cell under the flash the next move uses.
 * The one source of truth for a flight: `applyMove` and the board's animation
 * both call it, so they can't disagree.
 */
export function simulateFlight(
  puzzle: DancePuzzle,
  board: Pick<DanceBoard, "bee" | "flights">,
  path: readonly number[],
): FlightOutcome {
  const flash = flashFor(board.flights, puzzle.flashes.length);
  if (!isValidPath(path, board.bee, puzzle.size)) {
    return { valid: false, walked: [], end: board.bee, blocked: false, won: false, flash };
  }
  const blockedSet = new Set(puzzle.flashes[flash]);
  const centre = centreOf(puzzle.size);
  const walked: number[] = [];
  for (const cell of path) {
    walked.push(cell);
    if (cell === centre) return { valid: true, walked, end: cell, blocked: false, won: true, flash };
    if (blockedSet.has(cell)) {
      return { valid: true, walked, end: cell, blocked: true, won: false, flash };
    }
  }
  return { valid: true, walked, end: walked[walked.length - 1], blocked: false, won: false, flash };
}

// --- Solver -----------------------------------------------------------------

/**
 * Where a single flight can end from `bee` under a set of blocked cells.
 * Flood-fill over open cells; landing options are every reachable open cell
 * other than the bee's own, plus every blocked cell next to the bee or to a
 * reachable cell (the bee stops on it). `wins` is true when the centre is
 * reachable, in which case that flight can win outright.
 */
export function landingsFrom(
  bee: number,
  blocked: ReadonlySet<number>,
  size: number,
): { wins: boolean; landings: number[]; reach: number[] } {
  const centre = centreOf(size);
  const seen = new Set<number>([bee]);
  const queue = [bee];
  const landings = new Set<number>();
  let wins = false;
  for (let i = 0; i < queue.length; i++) {
    for (const n of neighbours(queue[i], size)) {
      if (seen.has(n)) continue;
      seen.add(n);
      if (n === centre) {
        wins = true;
        continue;
      }
      landings.add(n);
      if (!blocked.has(n)) queue.push(n);
    }
  }
  return { wins, landings: [...landings], reach: queue };
}

export interface Solution {
  /** Fewest flights to the hive, or null if it can't be reached. */
  par: number | null;
  /** One optimal sequence of paths, flown from the start. */
  paths: number[][];
}

/** Shortest path from `from` to `to` through open cells (plus `to` itself). */
function routeTo(from: number, to: number, blocked: ReadonlySet<number>, size: number): number[] {
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  const centre = centreOf(size);
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur === to) break;
    // Only expand through open, non-centre cells (the bee stops on others).
    if (cur !== from && (blocked.has(cur) || cur === centre)) continue;
    for (const n of neighbours(cur, size)) {
      if (prev.has(n)) continue;
      prev.set(n, cur);
      queue.push(n);
    }
  }
  const path: number[] = [];
  for (let c = to; c !== from; c = prev.get(c)!) path.unshift(c);
  return path;
}

/** Breadth-first search over (bee cell, flash index). */
export function solveDance(puzzle: Pick<DancePuzzle, "size" | "start" | "flashes">): Solution {
  const { size, flashes } = puzzle;
  const K = flashes.length;
  const sets = flashes.map((f) => new Set(f));
  const key = (cell: number, flash: number) => cell * K + flash;
  const parent = new Map<number, number>([[key(puzzle.start, 0), -1]]);
  let frontier = [key(puzzle.start, 0)];
  const centre = centreOf(size);

  const rebuild = (finalKey: number, winningCell: number): number[][] => {
    const states: number[] = [];
    for (let k = finalKey; k !== -1; k = parent.get(k)!) states.unshift(k);
    const paths: number[][] = [];
    for (let i = 1; i < states.length; i++) {
      const from = Math.floor(states[i - 1] / K);
      const flash = states[i - 1] % K;
      paths.push(routeTo(from, Math.floor(states[i] / K), sets[flash], size));
    }
    const last = states[states.length - 1];
    paths.push(routeTo(Math.floor(last / K), winningCell, sets[last % K], size));
    return paths;
  };

  for (let depth = 1; frontier.length > 0; depth++) {
    const next: number[] = [];
    for (const k of frontier) {
      const cell = Math.floor(k / K);
      const flash = k % K;
      const { wins, landings } = landingsFrom(cell, sets[flash], size);
      if (wins) return { par: depth, paths: rebuild(k, centre) };
      const nf = (flash + 1) % K;
      for (const l of landings) {
        const nk = key(l, nf);
        if (parent.has(nk)) continue;
        parent.set(nk, k);
        next.push(nk);
      }
    }
    frontier = next;
  }
  return { par: null, paths: [] };
}

// --- Parse ------------------------------------------------------------------

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** Validate a payload into puzzle fields, without par. Throws readable errors. */
export function readPayload(raw: unknown): Omit<DancePuzzle, "gameId" | "date" | "edition" | "par"> {
  if (!isObject(raw)) throw new Error("Puzzle must be an object with size, start and flashes");
  const { size, start, flashes } = raw;

  if (typeof size !== "number" || !Number.isInteger(size)) {
    throw new Error("`size` must be a whole number");
  }
  if (size < MIN_SIZE || size > MAX_SIZE || size % 2 === 0) {
    throw new Error(`\`size\` must be an odd number from ${MIN_SIZE} to ${MAX_SIZE}`);
  }

  if (
    !Array.isArray(start) ||
    start.length !== 2 ||
    !start.every((n) => typeof n === "number" && Number.isInteger(n))
  ) {
    throw new Error("`start` must be [row, col]");
  }
  const [sr, sc] = start as [number, number];
  if (sr < 0 || sr >= size || sc < 0 || sc >= size) {
    throw new Error(`\`start\` [${sr}, ${sc}] is off the ${size}×${size} grid`);
  }
  const startCell = sr * size + sc;
  const centre = centreOf(size);
  if (startCell === centre) throw new Error("The bee can't start on the hive (the centre cell)");

  if (!Array.isArray(flashes) || flashes.length < 1 || flashes.length > MAX_FLASHES) {
    throw new Error(`\`flashes\` must be a list of 1 to ${MAX_FLASHES} flashes`);
  }
  const parsed = flashes.map((flash, f) => {
    const label = `Flash ${f + 1}`;
    if (!Array.isArray(flash) || flash.length !== size) {
      throw new Error(`${label} must have ${size} rows`);
    }
    const blocked: number[] = [];
    flash.forEach((row, r) => {
      if (typeof row !== "string" || row.length !== size) {
        throw new Error(`${label}, row ${r + 1} must be ${size} characters of "." or "x"`);
      }
      for (let c = 0; c < size; c++) {
        const ch = row[c];
        if (ch === "x" || ch === "X") blocked.push(r * size + c);
        else if (ch !== ".") {
          throw new Error(`${label}, row ${r + 1} has "${ch}" — use "." for open and "x" for blocked`);
        }
      }
    });
    if (blocked.includes(centre)) throw new Error(`${label} blocks the hive — the centre is never blocked`);
    return blocked;
  });

  return { size, start: startCell, flashes: parsed };
}

export function parseDancePuzzle(raw: unknown, ctx: PuzzleContext): DancePuzzle {
  const fields = readPayload(raw);
  const { par } = solveDance(fields);
  // Unreachable in practice — the bee can always take one step — but cheap to keep honest.
  if (par === null) throw new Error("This dance is unsolvable: the bee can never reach the hive");
  return { gameId: ctx.gameId, date: ctx.date, edition: ctx.edition, ...fields, par };
}

/** The inverse of `readPayload`: puzzle fields back to an authored payload. */
export function toPayload(p: Pick<DancePuzzle, "size" | "start" | "flashes">): DancePayload {
  const { size } = p;
  return {
    size,
    start: [rowOf(p.start, size), colOf(p.start, size)],
    flashes: p.flashes.map((blocked) => {
      const set = new Set(blocked);
      return Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => (set.has(r * size + c) ? "x" : ".")).join(""),
      );
    }),
  };
}

// --- Rules ------------------------------------------------------------------

export function danceRules(gameId: string): GameRules<DancePuzzle, DanceBoard, DanceMove> {
  return {
    gameId,
    version: 1,

    createBoard(puzzle) {
      return { bee: puzzle.start, flights: 0, replays: 0, watched: false, won: false, log: [] };
    },

    applyMove(board, move, puzzle) {
      if (board.won) return "won";
      if (move.kind === "watch" || move.kind === "replay") {
        // The first watch is free; any later one is a replay, whatever it's called.
        if (board.watched) board.replays += 1;
        board.watched = true;
        return;
      }
      const outcome = simulateFlight(puzzle, board, move.path);
      if (!outcome.valid) return;
      board.log.push({
        path: [...move.path],
        stoppedAt: outcome.end,
        blocked: outcome.blocked,
        flash: outcome.flash,
      });
      board.bee = outcome.end;
      board.flights += 1;
      if (outcome.won) {
        board.won = true;
        return "won";
      }
    },

    progress(board, puzzle) {
      return { done: board.flights, total: puzzle.par };
    },

    summary(board, puzzle): ResultSummary {
      return {
        stats: [
          { label: "Moves", value: String(board.flights) },
          { label: "Replays", value: String(board.replays) },
        ],
        share: shareLines(board, puzzle),
      };
    },
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function shareLines(board: DanceBoard, puzzle: DancePuzzle): string[] {
  const head = `🐝 ${plural(board.flights, "move")} · par ${puzzle.par} · ${plural(board.replays, "replay")}`;
  const squares = board.log.map((f) => (f.blocked ? "⬛" : "🟨")).join("");
  return squares ? [head, squares] : [head];
}

// --- Generator --------------------------------------------------------------

export interface GenerateOptions {
  size: number;
  flashes: number;
  /** Target share of cells blocked per flash, roughly 0.1 to 0.4. */
  density: number;
  /** Start cell; defaults to a random corner. */
  start?: number;
  /** Candidates to try. */
  tries?: number;
}

/** The par band a size aims for: [min, ideal, max]. */
export function parBand(size: number): [number, number, number] {
  if (size <= 5) return [1, 2, 3];
  if (size <= 7) return [2, 3, 4];
  if (size <= 9) return [3, 4, 5];
  return [3, 5, 6];
}

/** Square ring of Chebyshev radius `r` around the centre, as a closed walk. */
function ringCells(size: number, r: number): number[] {
  const m = (size - 1) / 2;
  const top = m - r;
  const bottom = m + r;
  const cells: number[] = [];
  for (let c = top; c < bottom; c++) cells.push(top * size + c);
  for (let rr = top; rr < bottom; rr++) cells.push(rr * size + bottom);
  for (let c = bottom; c > top; c--) cells.push(bottom * size + c);
  for (let rr = bottom; rr > top; rr--) cells.push(rr * size + top);
  return cells;
}

/**
 * One dance-like stroke: an arc of a ring around the hive, a straight waggle
 * run, or a staircase. Free-form paths walk round anything that isn't a wall,
 * so every stroke is shaped to cut across routes to the centre.
 */
function stroke(rng: Rng, size: number): number[] {
  const m = (size - 1) / 2;
  const kind = rng();
  if (kind < 0.5) {
    // Arc: most of a ring, leaving a gap or two the reader has to remember.
    // Inner rings mostly: an arc along the board's edge rarely gets in the way.
    const r = rng() < 0.15 ? m : randInt(rng, 1, Math.max(1, m - 1));
    const ring = ringCells(size, r);
    const len = Math.max(2, Math.round(ring.length * (0.45 + rng() * 0.5)));
    const off = randInt(rng, 0, ring.length - 1);
    return Array.from({ length: len }, (_, i) => ring[(off + i) % ring.length]);
  }
  if (kind < 0.8) {
    // Waggle run: a row or column segment.
    const horizontal = rng() < 0.5;
    const line = randInt(rng, 0, size - 1);
    const len = randInt(rng, Math.ceil(size / 2), size);
    const from = randInt(rng, 0, size - len);
    return Array.from({ length: len }, (_, i) =>
      horizontal ? line * size + from + i : (from + i) * size + line,
    );
  }
  // Staircase: an orthogonally connected diagonal, which walls like a line.
  const cells: number[] = [];
  let r = randInt(rng, 0, size - 1);
  let c = randInt(rng, 0, size - 1);
  const dr = rng() < 0.5 ? 1 : -1;
  const dc = rng() < 0.5 ? 1 : -1;
  const steps = randInt(rng, size - 1, size * 2);
  for (let i = 0; i < steps; i++) {
    if (r < 0 || r >= size || c < 0 || c >= size) break;
    cells.push(r * size + c);
    if (i % 2 === 0) c += dc;
    else r += dr;
  }
  return cells;
}

function randomFlash(rng: Rng, size: number, density: number): number[] {
  const centre = centreOf(size);
  const target = Math.max(2, Math.round(size * size * density));
  const blocked = new Set<number>();
  for (let guard = 0; blocked.size < target && guard < 20; guard++) {
    for (const cell of stroke(rng, size)) if (cell !== centre) blocked.add(cell);
  }
  return [...blocked].sort((a, b) => a - b);
}

/**
 * Distance-to-hive for every (cell, flash) state, by relaxing until stable.
 * Used to score candidates; `solveDance` is the reference for par.
 */
function distances(size: number, flashes: number[][]) {
  const K = flashes.length;
  const n = size * size;
  const sets = flashes.map((f) => new Set(f));
  const trans: { wins: boolean; landings: number[] }[] = [];
  for (let cell = 0; cell < n; cell++) {
    for (let f = 0; f < K; f++) trans[cell * K + f] = landingsFrom(cell, sets[f], size);
  }
  const dist = new Array<number>(n * K).fill(Infinity);
  for (let s = 0; s < n * K; s++) if (trans[s].wins) dist[s] = 1;
  for (let changed = true; changed; ) {
    changed = false;
    for (let s = 0; s < n * K; s++) {
      if (dist[s] === 1) continue;
      const nf = ((s % K) + 1) % K;
      let best = dist[s];
      for (const l of trans[s].landings) best = Math.min(best, dist[l * K + nf] + 1);
      if (best < dist[s]) {
        dist[s] = best;
        changed = true;
      }
    }
  }
  return { dist, trans, K };
}

/**
 * Random dance patterns that make a good puzzle. Tries candidates and keeps
 * the best: par inside the size's band (and at least 2 from 7×7 up), then the
 * fewest first-move landings that stay on an optimal line — the more a
 * careless first flight costs, the more the dance is worth remembering.
 */
export function generateDance(rng: Rng, opts: GenerateOptions): DancePayload {
  const size = opts.size;
  const K = Math.max(1, Math.min(MAX_FLASHES, opts.flashes));
  const density = Math.max(0.05, Math.min(0.5, opts.density));
  const corners = [0, size - 1, size * (size - 1), size * size - 1];
  const [lo, ideal, hi] = parBand(size);
  const minPar = size >= 7 ? Math.max(2, lo) : lo;

  let best: { flashes: number[][]; start: number; score: number } | null = null;
  // Fewer candidates on big, many-flash dances, so Generate stays snappy.
  const tries = opts.tries ?? Math.max(24, Math.min(80, Math.round(2400 / (size * K))));
  for (let t = 0; t < tries; t++) {
    const start = opts.start ?? shuffle(rng, [...corners])[0];
    const flashes = Array.from({ length: K }, () => randomFlash(rng, size, density));
    const { dist, trans } = distances(size, flashes);
    const par = dist[start * K];
    if (!Number.isFinite(par)) continue;

    let score = -Math.abs(par - ideal) * 10;
    if (par < minPar) score -= 100;
    if (par > hi) score -= 40;
    if (par > 1) {
      const first = trans[start * K].landings;
      const good = first.filter((l) => dist[l * K + (1 % K)] === par - 1).length;
      score += (1 - good / Math.max(1, first.length)) * 5;
    }
    if (!best || score > best.score) best = { flashes, start, score };
  }

  // Fallback is unreachable (every candidate is solvable) but keeps types honest.
  const chosen = best ?? { flashes: Array.from({ length: K }, () => []), start: corners[0] };
  return toPayload({ size, start: chosen.start, flashes: chosen.flashes });
}

// --- Daily stand-ins ----------------------------------------------------------

/** Mon 5×5 up to Sat 9×9: harder as the week goes on. Indexed by UTC weekday. */
const WEEK: Array<{ size: number; flashes: number; density: number }> = [
  { size: 7, flashes: 3, density: 0.22 }, // Sun
  { size: 5, flashes: 2, density: 0.24 }, // Mon
  { size: 5, flashes: 3, density: 0.24 }, // Tue
  { size: 7, flashes: 2, density: 0.22 }, // Wed
  { size: 7, flashes: 3, density: 0.22 }, // Thu
  { size: 9, flashes: 3, density: 0.2 }, // Fri
  { size: 9, flashes: 4, density: 0.2 }, // Sat
];

export function weekdayOf(date: string): number {
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? 1 : d.getUTCDay();
}

export const dailySpec = (date: string) => WEEK[weekdayOf(date)];
