import type { GameRules, ResultSummary } from "@/lib/games/playStore";
import type { PuzzleContext } from "../types";
import { pick, randInt, shuffle, type Rng } from "../shared/random";

/**
 * Dance — a bee's waggle dance tells you the way.
 *
 * The reader watches a short dance: K flashes, each a pattern that blacks out
 * squares across the whole grid and leaves some open. K is the bee's distance
 * to the hive at the centre, so a perfect flight takes exactly K moves.
 *
 * Every move is one square, up, down or sideways, and move n happens during
 * flash n: the square the bee moves into must be open in that flash. The
 * reader plans a path from memory and flies it one square per flash. Moving
 * into a blacked-out square bumps the bee: it stays where it was, the move is
 * spent, and the rest of the path is dropped. After flash K the dance loops,
 * so move K + 1 uses flash 1 again. Reaching the hive wins (it's never dark).
 *
 * Server-safe: no React, no browser APIs.
 *
 * ## Payload (what the admin authors)
 *
 * ```json
 * {
 *   "size": 5,
 *   "start": [0, 0],
 *   "flashes": [
 *     [".xxxx", "x.x.x", "xx.xx", "x.x.x", "xxxxx"],
 *     ...one per move...
 *   ]
 * }
 * ```
 *
 * - `size`: odd, 5 to 11. The hive is the centre cell.
 * - `start`: `[row, col]`, zero-based, in bounds, not the centre.
 * - `flashes`: exactly one per square between the start and the hive (rows
 *   plus columns), each `size` strings of `size` characters, `x` for blacked
 *   out and `.` for open. The centre is never blacked out. At least one
 *   route must reach the hive in that many moves.
 */

// --- Types ------------------------------------------------------------------

export const MIN_SIZE = 5;
export const MAX_SIZE = 11;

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
  /** Per flash, the sorted indices of its blacked-out cells. */
  flashes: number[][];
  /** Fewest moves to the hive: the flash count. */
  par: number;
}

export interface FlightLog {
  /** Where the bee took off. */
  from: number;
  /** The path the reader planned. */
  path: number[];
  /** Squares the bee actually moved into. */
  walked: number[];
  /** The dark square that bumped the bee, if one did. */
  bumped: number | null;
}

export interface DanceBoard {
  bee: number;
  /** Moves spent, bumps included. Also the dance clock: move n uses flash n. */
  moves: number;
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

/** Squares from `cell` to the hive: the flash count a dance starting there needs. */
export function distanceToHive(cell: number, size: number): number {
  const m = (size - 1) / 2;
  return Math.abs(rowOf(cell, size) - m) + Math.abs(colOf(cell, size) - m);
}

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

/** Zero-based flash a move uses, given moves already spent. */
export const flashFor = (moves: number, flashCount: number) => moves % flashCount;

// --- Flight -----------------------------------------------------------------

export interface FlightOutcome {
  /** False if the path breaks the rules; nothing happens. */
  valid: boolean;
  /** Squares the bee moves into, in order. */
  walked: number[];
  /** Zero-based flash for each step taken, the bump included. */
  flashes: number[];
  /** The dark square that bumped the bee, or null. */
  bumped: number | null;
  /** Where the bee ends up. */
  end: number;
  /** Moves spent: walked steps plus one for a bump. */
  spent: number;
  won: boolean;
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
 * Fly `path` one square per flash from the bee's current cell. The one source
 * of truth for a flight: `applyMove` and the board's animation both call it,
 * so they can't disagree.
 */
export function simulateFlight(
  puzzle: Pick<DancePuzzle, "size" | "flashes">,
  board: Pick<DanceBoard, "bee" | "moves">,
  path: readonly number[],
): FlightOutcome {
  const none = { walked: [], flashes: [], bumped: null, end: board.bee, spent: 0, won: false };
  if (!isValidPath(path, board.bee, puzzle.size)) return { valid: false, ...none };
  const K = puzzle.flashes.length;
  const centre = centreOf(puzzle.size);
  const walked: number[] = [];
  const flashes: number[] = [];
  let end = board.bee;
  for (const cell of path) {
    const flash = flashFor(board.moves + flashes.length, K);
    flashes.push(flash);
    if (cell !== centre && puzzle.flashes[flash].includes(cell)) {
      return { valid: true, walked, flashes, bumped: cell, end, spent: flashes.length, won: false };
    }
    walked.push(cell);
    end = cell;
    if (cell === centre) break;
  }
  return { valid: true, walked, flashes, bumped: null, end, spent: flashes.length, won: end === centre };
}

// --- Solver -----------------------------------------------------------------

export interface Solution {
  /** Moves for a perfect flight (the flash count), or null if no route makes it. */
  par: number | null;
  /** How many different perfect routes there are. */
  routes: number;
  /** One perfect route (the squares entered), or empty. */
  route: number[];
}

/**
 * Count the routes that reach the hive in exactly K moves, move n entering a
 * square open in flash n. K is the distance to the hive, so every such route
 * heads straight in; a dynamic programme over (move, square) counts them.
 */
export function solveDance(puzzle: Pick<DancePuzzle, "size" | "start" | "flashes">): Solution {
  const { size, start, flashes } = puzzle;
  const K = flashes.length;
  const n = size * size;
  const centre = centreOf(size);
  const dark = flashes.map((f) => new Set(f));
  // ways[t][cell]: routes that stand on `cell` after t moves.
  const ways: number[][] = [Array.from({ length: n }, (_, c) => (c === start ? 1 : 0))];
  for (let t = 0; t < K; t++) {
    const next = new Array<number>(n).fill(0);
    ways[t].forEach((w, cell) => {
      if (!w) return;
      for (const nb of neighbours(cell, size)) {
        if (nb === centre || !dark[t].has(nb)) next[nb] += w;
      }
    });
    ways.push(next);
  }
  const routes = K > 0 ? ways[K][centre] : 0;
  if (!routes) return { par: null, routes: 0, route: [] };

  // Walk one route back from the hive.
  const route = [centre];
  for (let t = K - 1; t > 0; t--) {
    const here = route[0];
    const from = neighbours(here, size).find((c) => ways[t][c] > 0)!;
    route.unshift(from);
  }
  return { par: K, routes, route };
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

  const need = distanceToHive(startCell, size);
  if (!Array.isArray(flashes) || flashes.length !== need) {
    const have = Array.isArray(flashes) ? flashes.length : 0;
    throw new Error(
      `The bee starts ${need} moves from the hive, so the dance needs ${need} flashes (it has ${have})`,
    );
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
    if (blocked.includes(centre)) throw new Error(`${label} blacks out the hive — the centre is never dark`);
    return blocked;
  });

  return { size, start: startCell, flashes: parsed };
}

export function parseDancePuzzle(raw: unknown, ctx: PuzzleContext): DancePuzzle {
  const fields = readPayload(raw);
  const { par } = solveDance(fields);
  if (par === null) {
    throw new Error(
      `No route reaches the hive in ${fields.flashes.length} moves — open a square for each move`,
    );
  }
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
    version: 2,

    createBoard(puzzle) {
      return { bee: puzzle.start, moves: 0, replays: 0, watched: false, won: false, log: [] };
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
        from: board.bee,
        path: [...move.path],
        walked: outcome.walked,
        bumped: outcome.bumped,
      });
      board.bee = outcome.end;
      board.moves += outcome.spent;
      if (outcome.won) {
        board.won = true;
        return "won";
      }
    },

    progress(board, puzzle) {
      return { done: board.moves, total: puzzle.par };
    },

    summary(board, puzzle): ResultSummary {
      return {
        stats: [
          { label: "Moves", value: String(board.moves) },
          { label: "Replays", value: String(board.replays) },
        ],
        share: shareLines(board, puzzle),
        versus: { label: "Moves", value: board.moves, unit: "moves", lowerWins: true },
      };
    },
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function shareLines(board: DanceBoard, puzzle: DancePuzzle): string[] {
  const head = `🐝 ${plural(board.moves, "move")} · par ${puzzle.par} · ${plural(board.replays, "replay")}`;
  const squares = board.log
    .map((f) => "🟨".repeat(f.walked.length) + (f.bumped !== null ? "⬛" : ""))
    .join("");
  return squares ? [head, squares] : [head];
}

// --- Generator --------------------------------------------------------------

export interface GenerateOptions {
  size: number;
  /** Start cell; defaults to a random corner. */
  start?: number;
  /** Perfect routes to aim for: 1 is the hardest. */
  routes?: number;
  /** Candidates to try. */
  tries?: number;
}

type Pattern = (r: number, c: number) => boolean;

/**
 * One whole-grid flash pattern: true where the square goes dark. Stripes,
 * diagonals, checkers, rings and diamonds, at a random phase, so each flash
 * reads as a shape to remember rather than noise.
 */
function randomPattern(rng: Rng, size: number): Pattern {
  const m = (size - 1) / 2;
  const ph = randInt(rng, 0, 5);
  const p = randInt(rng, 2, 3);
  const kinds: Pattern[] = [
    (r) => (r + ph) % p !== 0, // rows
    (_, c) => (c + ph) % p !== 0, // columns
    (r, c) => (r + c + ph) % p !== 0, // diagonals
    (r, c) => (r - c + size * 3 + ph) % p !== 0, // anti-diagonals
    (r, c) => (r + c + ph) % 2 === 0, // checker
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 2) + ph) % 2 === 0, // big checker
    (r, c) => (Math.max(Math.abs(r - m), Math.abs(c - m)) + ph) % 2 === 0, // rings
    (r, c) => (Math.abs(r - m) + Math.abs(c - m) + ph) % 2 === 0, // diamonds
    (r, c) => (r < m) !== (c < m) !== (ph % 2 === 0) || r === m || c === m, // quarters and cross
  ];
  return pick(rng, kinds);
}

/** A random straight-in route from `start` to the hive: the squares entered. */
function plantRoute(rng: Rng, start: number, size: number): number[] {
  const m = (size - 1) / 2;
  const r0 = rowOf(start, size);
  const c0 = colOf(start, size);
  const steps = shuffle(rng, [
    ...Array<"r">(Math.abs(m - r0)).fill("r"),
    ...Array<"c">(Math.abs(m - c0)).fill("c"),
  ]);
  let r = r0;
  let c = c0;
  return steps.map((s) => {
    if (s === "r") r += Math.sign(m - r0);
    else c += Math.sign(m - c0);
    return r * size + c;
  });
}

/**
 * A dance with one whole-grid pattern per move. A straight-in route is planted
 * first and each flash keeps its square open, so the puzzle always solves in
 * par; a few dark squares are opened at random so the gaps aren't only on the
 * route. The best candidate has a perfect-route count closest to `routes`.
 */
export function generateDance(rng: Rng, opts: GenerateOptions): DancePayload {
  const { size } = opts;
  const centre = centreOf(size);
  const corners = [0, size - 1, size * (size - 1), size * size - 1];
  const target = Math.max(1, opts.routes ?? 2);
  const tries = opts.tries ?? 40;

  let best: { start: number; flashes: number[][]; score: number } | null = null;
  for (let t = 0; t < tries; t++) {
    const start = opts.start ?? pick(rng, corners);
    const route = plantRoute(rng, start, size);
    const flashes = route.map((keep) => {
      const dark = randomPattern(rng, size);
      const cells: number[] = [];
      for (let cell = 0; cell < size * size; cell++) {
        if (cell === centre || cell === keep) continue;
        if (dark(rowOf(cell, size), colOf(cell, size)) && rng() > 0.08) cells.push(cell);
      }
      return cells;
    });
    const { routes } = solveDance({ size, start, flashes });
    const score = -Math.abs(Math.log(routes) - Math.log(target));
    if (!best || score > best.score) best = { start, flashes, score };
  }
  return toPayload({ size, start: best!.start, flashes: best!.flashes });
}

// --- Daily stand-ins ----------------------------------------------------------

/** Mon 5×5 up to Sat 9×9: harder as the week goes on. Indexed by UTC weekday. */
const WEEK: GenerateOptions[] = [
  { size: 7, routes: 2 }, // Sun
  { size: 5, routes: 3 }, // Mon
  { size: 5, routes: 1 }, // Tue
  { size: 7, routes: 3 }, // Wed
  { size: 7, routes: 1 }, // Thu
  { size: 9, routes: 2 }, // Fri
  { size: 9, routes: 1 }, // Sat
];

export function weekdayOf(date: string): number {
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? 1 : d.getUTCDay();
}

export const dailySpec = (date: string) => WEEK[weekdayOf(date)];
