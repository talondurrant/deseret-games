import type { GameRules } from "@/lib/games/playStore";
import { randInt, shuffle, type Rng } from "../shared/random";
import type { PuzzleContext } from "../types";

/**
 * Scout — draw one closed loop from the hive, through the meadow and back.
 *
 * A W×H grid of square cells. The reader draws a simple loop of orthogonally
 * adjacent cells that starts and ends at the hive and uses only empty cells
 * (plus the hive). Flowers and obstacles can't be crossed. A flower with P
 * petals must have exactly P of its four neighbours on the loop; a bud (0
 * petals) must have none. Any loop that satisfies every flower wins.
 *
 * Authored payload (what the admin saves):
 *
 *   {
 *     "width": 7,
 *     "height": 7,
 *     "grid": [               // `height` rows of `width` characters
 *       ".......",            //   .  empty meadow
 *       "..3.#..",            //   H  the hive (exactly one)
 *       "H......",            //   0–4  a flower with that many petals
 *       ...                   //   #  an obstacle (rock or pond)
 *     ],
 *     "solution": [[2,0], [1,0], ...]
 *   }
 *
 * `solution` is the author's loop as [row, column] pairs (0-based), starting
 * at the hive; the step from the last cell back to the hive is implied, so
 * don't repeat the hive at the end (a trailing repeat is tolerated). It proves
 * the puzzle is solvable and is dropped by `parsePuzzle`, so it never reaches
 * the reader.
 */

export const MIN_SIZE = 4;
export const MAX_SIZE = 10;
export const MIN_LOOP = 4;

export interface ScoutPayload {
  width: number;
  height: number;
  grid: string[];
  solution: Array<[number, number]>;
}

/** The shape everything below reads: a flat string of cell codes, row-major. */
export interface ScoutLayout {
  width: number;
  height: number;
  /** `width * height` characters from `.H#01234`. */
  cells: string;
}

export interface ScoutFlower {
  cell: number;
  petals: number;
}

export interface ScoutPuzzle extends ScoutLayout {
  hive: number;
  flowers: ScoutFlower[];
}

export interface ScoutBoard {
  /** Cell indices from the hive. Empty before the first step. */
  path: number[];
  /** True once the trail has come back into the hive. */
  closed: boolean;
}

/** The board computes the new trail and sends the whole thing. */
export type ScoutMove = { kind: "set"; path: number[]; closed: boolean };

// --- Geometry ----------------------------------------------------------------

export const isFlowerCode = (ch: string) => ch >= "0" && ch <= "4";
export const isPassableCode = (ch: string) => ch === "." || ch === "H";

export function neighbours(layout: Pick<ScoutLayout, "width" | "height">, cell: number): number[] {
  const { width, height } = layout;
  const r = Math.floor(cell / width);
  const c = cell % width;
  const out: number[] = [];
  if (r > 0) out.push(cell - width);
  if (c < width - 1) out.push(cell + 1);
  if (r < height - 1) out.push(cell + width);
  if (c > 0) out.push(cell - 1);
  return out;
}

export function adjacent(width: number, a: number, b: number): boolean {
  const ra = Math.floor(a / width);
  const rb = Math.floor(b / width);
  if (ra === rb) return Math.abs(a - b) === 1;
  return (a % width === b % width) && Math.abs(ra - rb) === 1;
}

/** "row 3, column 2" — 1-based, for messages an editor reads. */
export function cellName(width: number, cell: number): string {
  return `row ${Math.floor(cell / width) + 1}, column ${(cell % width) + 1}`;
}

export function flowersOf(layout: ScoutLayout): ScoutFlower[] {
  const out: ScoutFlower[] = [];
  for (let i = 0; i < layout.cells.length; i++) {
    const ch = layout.cells[i];
    if (isFlowerCode(ch)) out.push({ cell: i, petals: Number(ch) });
  }
  return out;
}

/** How many of a cell's four neighbours are on the trail. */
export function touchesOf(layout: ScoutLayout, onPath: ReadonlySet<number>, cell: number): number {
  let n = 0;
  for (const nb of neighbours(layout, cell)) if (onPath.has(nb)) n++;
  return n;
}

/**
 * Why `path` isn't a legal (open) trail, or null if it is: it starts at the
 * hive, steps between adjacent cells, uses only passable cells, and never
 * revisits one. An empty path is legal.
 */
export function pathError(layout: ScoutLayout, path: readonly number[]): string | null {
  if (path.length === 0) return null;
  const size = layout.width * layout.height;
  const seen = new Set<number>();
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (!Number.isInteger(cell) || cell < 0 || cell >= size) return `Step ${i + 1} is off the grid`;
    const code = layout.cells[cell];
    if (i === 0 && code !== "H") return "The loop must start at the hive";
    if (i > 0 && code !== ".") {
      const what = code === "H" ? "returns to the hive early" : isFlowerCode(code) ? "crosses a flower" : "crosses an obstacle";
      return `The loop ${what} at ${cellName(layout.width, cell)}`;
    }
    if (seen.has(cell)) return `The loop visits ${cellName(layout.width, cell)} twice`;
    if (i > 0 && !adjacent(layout.width, path[i - 1], cell)) {
      return `The loop jumps from ${cellName(layout.width, path[i - 1])} to ${cellName(layout.width, cell)}`;
    }
    seen.add(cell);
  }
  return null;
}

/** Can a legal open path be closed back into the hive? */
export function canClose(layout: ScoutLayout, path: readonly number[]): boolean {
  return path.length >= MIN_LOOP && adjacent(layout.width, path[path.length - 1], path[0]);
}

export interface FlowerCheck extends ScoutFlower {
  touches: number;
}

export function checkFlowers(layout: ScoutLayout, path: readonly number[]): FlowerCheck[] {
  const onPath = new Set(path);
  return flowersOf(layout).map((f) => ({ ...f, touches: touchesOf(layout, onPath, f.cell) }));
}

// --- Trail editing (shared by the board and the admin editor) ----------------

export interface Trail {
  path: number[];
  closed: boolean;
}

/**
 * The trail after the reader taps or drags onto `cell`, or null for no change.
 *
 * - Empty trail: the hive starts it (a cell beside the hive starts it too).
 * - A cell beside the open end extends the trail; the hive closes it.
 * - Dragging back onto the previous cell retracts one step; dragging back out
 *   of a just-closed hive reopens it.
 * - Tapping a cell already on the trail cuts the trail back to it.
 */
export function stepTrail(
  layout: ScoutLayout,
  trail: Trail,
  cell: number,
  gesture: "tap" | "drag",
): Trail | null {
  const { path, closed } = trail;
  const hive = layout.cells.indexOf("H");
  if (hive < 0 || cell < 0 || cell >= layout.cells.length) return null;
  const end = path[path.length - 1];
  const free = (c: number) => layout.cells[c] === "." && !path.includes(c);

  if (path.length === 0) {
    if (cell === hive) return { path: [hive], closed: false };
    if (gesture === "tap" && free(cell) && adjacent(layout.width, hive, cell)) {
      return { path: [hive, cell], closed: false };
    }
    return null;
  }

  if (closed) {
    if (gesture === "drag") return cell === end ? { path, closed: false } : null;
    const at = path.indexOf(cell);
    if (at < 0) return null;
    return { path: path.slice(0, at + 1), closed: false };
  }

  if (cell === end) return null;
  if (cell === hive && canClose(layout, path)) return { path, closed: true };
  if (gesture === "drag" && path.length >= 2 && cell === path[path.length - 2]) {
    return { path: path.slice(0, -1), closed: false };
  }
  if (free(cell) && adjacent(layout.width, end, cell)) return { path: [...path, cell], closed: false };
  if (gesture === "tap") {
    const at = path.indexOf(cell);
    if (at >= 0) return { path: path.slice(0, at + 1), closed: false };
  }
  return null;
}

/**
 * A drag onto `cell`. Fast drags can cut a corner and skip straight to a
 * diagonal cell; bridge those through whichever shared neighbour works.
 */
export function dragTrail(layout: ScoutLayout, trail: Trail, cell: number): Trail | null {
  const direct = stepTrail(layout, trail, cell, "drag");
  if (direct || trail.path.length === 0 || trail.closed) return direct;
  const end = trail.path[trail.path.length - 1];
  const w = layout.width;
  const dr = Math.floor(cell / w) - Math.floor(end / w);
  const dc = (cell % w) - (end % w);
  if (Math.abs(dr) !== 1 || Math.abs(dc) !== 1) return null;
  for (const via of [end + dc, end + dr * w]) {
    const mid = stepTrail(layout, trail, via, "drag");
    const next = mid && stepTrail(layout, mid, cell, "drag");
    if (next) return next;
  }
  return null;
}

// --- Rules -------------------------------------------------------------------

function satisfiedCount(puzzle: ScoutPuzzle, path: readonly number[]): number {
  const onPath = new Set(path);
  let n = 0;
  for (const f of puzzle.flowers) if (touchesOf(puzzle, onPath, f.cell) === f.petals) n++;
  return n;
}

export const scoutRules: GameRules<ScoutPuzzle, ScoutBoard, ScoutMove> = {
  gameId: "scout",
  version: 1,

  createBoard() {
    return { path: [], closed: false };
  },

  applyMove(board, move, puzzle) {
    if (!move || move.kind !== "set" || !Array.isArray(move.path)) return;
    const path = move.path.slice();
    const closed = move.closed === true;
    if (pathError(puzzle, path) !== null) return;
    if (closed && !canClose(puzzle, path)) return;
    board.path = path;
    board.closed = closed;
    if (closed && satisfiedCount(puzzle, path) === puzzle.flowers.length) return "won";
  },

  progress(board, puzzle) {
    return { done: satisfiedCount(puzzle, board.path), total: puzzle.flowers.length };
  },

  summary(board, puzzle) {
    const flowers = puzzle.flowers.length;
    return {
      stats: [{ label: "Loop", value: `${board.path.length} cells` }],
      share: [`🌼 Loop of ${board.path.length} · ${flowers} ${flowers === 1 ? "flower" : "flowers"}`],
    };
  },
};

// --- Validation and parsing --------------------------------------------------

export interface ScoutCheck {
  /** Everything wrong, in reading order. Empty means publishable. */
  errors: string[];
  /** Flowers whose touch count doesn't match their petals on the solution. */
  offFlowers: FlowerCheck[];
  /** Whether the solution is a legal closed loop (flowers aside). */
  loopOk: boolean;
}

/** Validate a layout plus its solution loop (cell indices from the hive). */
export function checkScout(layout: ScoutLayout, solution: readonly number[]): ScoutCheck {
  const errors: string[] = [];
  const { width, height, cells } = layout;
  if (width < MIN_SIZE || width > MAX_SIZE || height < MIN_SIZE || height > MAX_SIZE) {
    errors.push(`The grid must be between ${MIN_SIZE} and ${MAX_SIZE} cells on each side`);
  }
  const hives = [...cells].filter((ch) => ch === "H").length;
  if (hives === 0) errors.push("Place the hive");
  if (hives > 1) errors.push("There can only be one hive");
  const flowers = flowersOf(layout);
  if (flowers.length === 0) errors.push("Add at least one flower");

  let loopOk = false;
  if (hives === 1) {
    if (solution.length === 0) {
      errors.push("Draw the solution loop");
    } else {
      const err = pathError(layout, solution);
      if (err) errors.push(err.replace(/^The loop/, "The solution"));
      else if (!canClose(layout, solution)) errors.push("The solution loop doesn't return to the hive");
      else loopOk = true;
    }
  }

  const offFlowers = checkFlowers(layout, solution).filter((f) => f.touches !== f.petals);
  if (loopOk) {
    for (const f of offFlowers) {
      errors.push(
        `The flower at ${cellName(width, f.cell)} has ${f.petals} ${f.petals === 1 ? "petal" : "petals"} but the solution touches it ${f.touches} ${f.touches === 1 ? "time" : "times"}`,
      );
    }
  }
  return { errors, offFlowers, loopOk };
}

/** Lenient read of a payload into a layout — for the editor, never throws. */
export function readPayload(raw: unknown): { layout: ScoutLayout; solution: number[] } {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ScoutPayload, unknown>>;
  const clamp = (n: unknown, fallback: number) =>
    typeof n === "number" && Number.isInteger(n) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, n)) : fallback;
  const rows = Array.isArray(p.grid) ? p.grid.map((r) => (typeof r === "string" ? r : "")) : [];
  const width = clamp(p.width, rows[0]?.length || 7);
  const height = clamp(p.height, rows.length || 7);
  let cells = "";
  for (let r = 0; r < height; r++) {
    const row = rows[r] ?? "";
    for (let c = 0; c < width; c++) {
      const ch = row[c] ?? ".";
      cells += ".H#01234".includes(ch) ? ch : ".";
    }
  }
  const solution: number[] = [];
  if (Array.isArray(p.solution)) {
    for (const step of p.solution) {
      if (!Array.isArray(step) || step.length !== 2) break;
      const [r, c] = step as unknown[];
      if (typeof r !== "number" || typeof c !== "number") break;
      if (r < 0 || r >= height || c < 0 || c >= width) break;
      solution.push(r * width + c);
    }
  }
  if (solution.length > 1 && solution[solution.length - 1] === solution[0]) solution.pop();
  return { layout: { width, height, cells }, solution };
}

/** The payload for a layout and solution, as the admin saves it. */
export function toPayload(layout: ScoutLayout, solution: readonly number[]): ScoutPayload {
  const grid: string[] = [];
  for (let r = 0; r < layout.height; r++) {
    grid.push(layout.cells.slice(r * layout.width, (r + 1) * layout.width));
  }
  return {
    width: layout.width,
    height: layout.height,
    grid,
    solution: solution.map((cell) => [Math.floor(cell / layout.width), cell % layout.width]),
  };
}

export function parseScoutPuzzle(raw: unknown, _ctx?: PuzzleContext): ScoutPuzzle {
  void _ctx;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Puzzle must be an object");
  const p = raw as Record<string, unknown>;
  const { width, height } = p;
  if (typeof width !== "number" || !Number.isInteger(width)) throw new Error("`width` must be a whole number");
  if (typeof height !== "number" || !Number.isInteger(height)) throw new Error("`height` must be a whole number");
  if (width < MIN_SIZE || width > MAX_SIZE || height < MIN_SIZE || height > MAX_SIZE) {
    throw new Error(`\`width\` and \`height\` must be between ${MIN_SIZE} and ${MAX_SIZE}`);
  }
  if (!Array.isArray(p.grid) || p.grid.length !== height) {
    throw new Error(`\`grid\` must be a list of ${height} rows`);
  }
  let cells = "";
  p.grid.forEach((row, r) => {
    if (typeof row !== "string" || row.length !== width) {
      throw new Error(`Row ${r + 1} of \`grid\` must be a string of ${width} characters`);
    }
    for (let c = 0; c < width; c++) {
      if (!".H#01234".includes(row[c])) {
        throw new Error(`Unknown cell "${row[c]}" at row ${r + 1}, column ${c + 1} (use . H # or 0–4)`);
      }
    }
    cells += row;
  });

  if (!Array.isArray(p.solution)) throw new Error("`solution` must be a list of [row, column] pairs");
  const solution: number[] = [];
  p.solution.forEach((step, i) => {
    if (
      !Array.isArray(step) ||
      step.length !== 2 ||
      !step.every((n) => typeof n === "number" && Number.isInteger(n))
    ) {
      throw new Error(`Solution step ${i + 1} must be a [row, column] pair`);
    }
    const [r, c] = step as [number, number];
    if (r < 0 || r >= height || c < 0 || c >= width) throw new Error(`Solution step ${i + 1} is off the grid`);
    solution.push(r * width + c);
  });
  if (solution.length > 1 && solution[solution.length - 1] === solution[0]) solution.pop();

  const layout: ScoutLayout = { width, height, cells };
  const check = checkScout(layout, solution);
  if (check.errors.length > 0) throw new Error(check.errors[0]);

  // The solution is deliberately not carried forward.
  return { width, height, cells, hive: cells.indexOf("H"), flowers: flowersOf(layout) };
}

// --- Generator ---------------------------------------------------------------

export interface GenerateOptions {
  width: number;
  height: number;
}

/**
 * A random puzzle with its solution.
 *
 * The loop is the boundary of a random simply-connected region of "faces" —
 * the unit squares whose corners are four neighbouring cell centres. Growing
 * the region one face at a time, and refusing any face that would pinch the
 * boundary or enclose a hole, keeps the boundary a single simple cycle through
 * cell centres. Flowers then go on cells off the loop with petals equal to
 * their real touch count, favouring the 2s, 3s and 4s that pin the shape down,
 * and obstacles fill in a few more cells near the loop.
 */
export function generateScout(rng: Rng, opts: GenerateOptions): ScoutPayload {
  const width = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(opts.width)));
  const height = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(opts.height)));
  // Search nodes shared by every attempt, so generation time stays bounded
  // (a few milliseconds at weekday sizes) and deterministic.
  const budget = { left: 100_000 };
  let best: ScoutPayload | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const loop = randomLoop(rng, width, height);
    if (loop.length < Math.min(width, height) * 2 && attempt < 8) continue;
    const { payload, settled } = dress(rng, width, height, loop, budget);
    best ??= payload;
    if (settled) return payload;
    if (budget.left <= 0) break;
  }
  return best ?? dress(rng, width, height, randomLoop(rng, width, height), budget).payload;
}

function randomLoop(rng: Rng, width: number, height: number): number[] {
  const fw = width - 1;
  const fh = height - 1;
  const faces = fw * fh;
  const inRegion = new Uint8Array(faces);
  const face = (i: number, j: number) => (i < 0 || j < 0 || i >= fh || j >= fw ? 0 : inRegion[i * fw + j]);

  // A vertex (cell) pinches if exactly its two diagonal faces are in.
  const pinched = (r: number, c: number) => {
    const a = face(r - 1, c - 1);
    const b = face(r - 1, c);
    const d = face(r, c - 1);
    const e = face(r, c);
    return a + b + d + e === 2 && a === e;
  };

  const boundaryCount = () => {
    let n = 0;
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const k = face(r - 1, c - 1) + face(r - 1, c) + face(r, c - 1) + face(r, c);
        if (k > 0 && k < 4) n++;
      }
    }
    return n;
  };

  // Trace the boundary from a boundary cell; returns the cycle.
  const trace = (): number[] => {
    const onEdge = (a: number, b: number) => {
      // Edge between neighbouring cells a and b is on the loop when exactly one
      // of the two faces it separates is in the region.
      const ra = Math.floor(a / width);
      const ca = a % width;
      const rb = Math.floor(b / width);
      const cb = b % width;
      if (ra === rb) {
        const c = Math.min(ca, cb);
        return face(ra - 1, c) !== face(ra, c);
      }
      const r = Math.min(ra, rb);
      return face(r, ca - 1) !== face(r, ca);
    };
    let start = -1;
    for (let cell = 0; cell < width * height && start < 0; cell++) {
      const r = Math.floor(cell / width);
      const c = cell % width;
      const k = face(r - 1, c - 1) + face(r - 1, c) + face(r, c - 1) + face(r, c);
      if (k > 0 && k < 4) start = cell;
    }
    const cycle = [start];
    let prev = -1;
    let cur = start;
    for (let guard = 0; guard < width * height; guard++) {
      const next = neighbours({ width, height }, cur).find((nb) => nb !== prev && onEdge(cur, nb));
      if (next === undefined || next === start) break;
      cycle.push(next);
      prev = cur;
      cur = next;
    }
    return cycle;
  };

  const target = randInt(rng, Math.round(faces * 0.3), Math.round(faces * 0.55));
  const seed = randInt(rng, 0, faces - 1);
  inRegion[seed] = 1;
  let size = 1;

  while (size < target) {
    const candidates: Array<{ f: number; w: number }> = [];
    for (let f = 0; f < faces; f++) {
      if (inRegion[f]) continue;
      const i = Math.floor(f / fw);
      const j = f % fw;
      const n = face(i - 1, j) + face(i + 1, j) + face(i, j - 1) + face(i, j + 1);
      // Two neighbours fills a corner, which keeps shapes chunky; one makes an
      // arm; three or four fills a notch and flattens the shape out.
      if (n > 0) candidates.push({ f, w: n === 1 ? 2 : n === 2 ? 3 : 1 });
    }
    // Weighted order, then take the first that keeps a simple boundary.
    const order = candidates.map((c) => ({ f: c.f, key: Math.pow(rng(), 1 / c.w) }));
    order.sort((a, b) => b.key - a.key);
    let grew = false;
    for (const { f } of order) {
      const i = Math.floor(f / fw);
      const j = f % fw;
      inRegion[f] = 1;
      const ok =
        !pinched(i, j) && !pinched(i, j + 1) && !pinched(i + 1, j) && !pinched(i + 1, j + 1) &&
        trace().length === boundaryCount();
      if (ok) {
        grew = true;
        size++;
        break;
      }
      inRegion[f] = 0;
    }
    if (!grew) break;
  }
  return trace();
}

function dress(
  rng: Rng,
  width: number,
  height: number,
  loop: number[],
  budget: { left: number },
): { payload: ScoutPayload; settled: boolean } {
  const layout = { width, height };
  const size = width * height;
  const onLoop = new Set(loop);

  // Hive on a random loop cell; walk the loop from there in either direction.
  const at = randInt(rng, 0, loop.length - 1);
  let solution = [...loop.slice(at), ...loop.slice(0, at)];
  if (rng() < 0.5) solution = [solution[0], ...solution.slice(1).reverse()];

  const codes: string[] = Array.from({ length: size }, () => ".");
  codes[solution[0]] = "H";

  const touches = (cell: number) => neighbours(layout, cell).filter((nb) => onLoop.has(nb)).length;
  const off = shuffle(rng, Array.from({ length: size }, (_, i) => i).filter((i) => !onLoop.has(i)));

  // Flowers: mostly 2–4, a few 1s, a bud or two that sits near the loop.
  const wanted = Math.max(3, Math.round(size / 9));
  const caps = [2, 2, wanted, wanted, wanted];
  const weight = [1, 2, 6, 7, 7];
  const nearLoop = (cell: number) =>
    neighbours(layout, cell).some((nb) => !onLoop.has(nb) && touches(nb) > 0);
  const pool = off.map((cell) => {
    const t = touches(cell);
    const w = t === 0 && !nearLoop(cell) ? 0.2 : weight[t];
    return { cell, t, key: Math.pow(rng(), 1 / w) };
  });
  pool.sort((a, b) => b.key - a.key);
  const used = [0, 0, 0, 0, 0];
  let placed = 0;
  for (const { cell, t } of pool) {
    if (placed >= wanted) break;
    if (used[t] >= caps[t]) continue;
    codes[cell] = String(t);
    used[t]++;
    placed++;
  }

  // Obstacles: a handful of the remaining off-loop cells, mostly beside it.
  const free = off.filter((cell) => codes[cell] === ".");
  const rocks = Math.min(free.length, Math.round(size * (0.07 + rng() * 0.06)));
  const rockPool = free.map((cell) => ({ cell, key: Math.pow(rng(), 1 / (touches(cell) > 0 ? 3 : 1)) }));
  rockPool.sort((a, b) => b.key - a.key);
  for (const { cell } of rockPool.slice(0, rocks)) codes[cell] = "#";

  const settled = tighten(rng, { width, height }, solution, codes, budget);
  return { payload: toPayload({ width, height, cells: codes.join("") }, solution), settled };
}

/**
 * Add flowers until the author's loop is the only one, or the budget runs out.
 * Each round looks for another loop that satisfies every flower so far, then
 * plants a flower that tells the two apart: on a cell the other loop crosses,
 * or beside the loops (perhaps on an obstacle) where they touch it a different
 * number of times. The
 * search is capped by node count rather than time, so it stays deterministic.
 */
function tighten(
  rng: Rng,
  layout: { width: number; height: number },
  solution: number[],
  codes: string[],
  budget: { left: number },
): boolean {
  const size = layout.width * layout.height;
  const onLoop = new Set(solution);
  const touchesOn = (set: ReadonlySet<number>, cell: number) =>
    neighbours(layout, cell).filter((nb) => set.has(nb)).length;
  const maxAdds = Math.max(3, Math.round(size / 6));
  for (let round = 0; round < maxAdds; round++) {
    if (budget.left <= 0) return false;
    const { alt, exhausted } = findOtherLoop({ ...layout, cells: codes.join("") }, onLoop, budget);
    if (!alt) return !exhausted;
    const altSet = new Set(alt);
    const options: Array<{ cell: number; w: number }> = [];
    for (let cell = 0; cell < size; cell++) {
      // An obstacle can become a flower too: both are impassable, so the
      // author's loop is unaffected.
      if ((codes[cell] !== "." && codes[cell] !== "#") || onLoop.has(cell)) continue;
      const t = touchesOn(onLoop, cell);
      if (altSet.has(cell)) options.push({ cell, w: t >= 2 ? 3 : 1 });
      else if (touchesOn(altSet, cell) !== t) options.push({ cell, w: t >= 2 ? 6 : t === 1 ? 3 : 1.5 });
    }
    if (options.length === 0) return false;
    options.forEach((o) => (o.w = Math.pow(rng(), 1 / o.w)));
    options.sort((a, b) => b.w - a.w);
    const cell = options[0].cell;
    codes[cell] = String(touchesOn(onLoop, cell));
  }
  return false;
}

/**
 * Depth-first search for loops that satisfy every flower, each loop reported
 * once (in one direction). `accept` returns true to stop. Prunes when a flower
 * is over-touched, when the hive can no longer be reached, or when a flower
 * can no longer collect enough touches from the cells still reachable.
 * `exhausted` is true if the search hit `budget` nodes before finishing.
 */
export function searchLoops(
  layout: ScoutLayout,
  budget: number,
  accept: (path: number[]) => boolean,
): { exhausted: boolean; nodes: number } {
  const { cells } = layout;
  const n = cells.length;
  const hive = cells.indexOf("H");
  if (hive < 0) return { exhausted: false, nodes: 0 };
  const need = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) if (isFlowerCode(cells[i])) need[i] = Number(cells[i]);
  const flowerCells = flowersOf(layout).map((f) => f.cell);
  const nbs = Array.from({ length: n }, (_, i) => neighbours(layout, i));
  const touch = new Int8Array(n);
  const on = new Uint8Array(n);
  const mark = new Uint32Array(n);
  const stack = new Int32Array(n);
  let stamp = 0;
  const path = [hive];
  let nodes = 0;
  let stopped = false;

  // Returns false if a flower is now over-touched.
  const visit = (cell: number, d: number) => {
    let ok = true;
    for (const nb of nbs[cell]) {
      if (need[nb] < 0) continue;
      touch[nb] += d;
      if (touch[nb] > need[nb]) ok = false;
    }
    return ok;
  };

  // Can the trail from `cur` still get home and still satisfy every flower?
  const viable = (cur: number) => {
    stamp++;
    let top = 0;
    let home = false;
    for (const nb of nbs[cur]) {
      if (nb === hive && path.length >= 3) home = true;
      if (!on[nb] && cells[nb] === "." && mark[nb] !== stamp) {
        mark[nb] = stamp;
        stack[top++] = nb;
      }
    }
    for (let k = 0; k < top; k++) {
      for (const nb of nbs[stack[k]]) {
        if (nb === hive) home = true;
        else if (!on[nb] && cells[nb] === "." && mark[nb] !== stamp) {
          mark[nb] = stamp;
          stack[top++] = nb;
        }
      }
    }
    if (!home) return false;
    for (const f of flowerCells) {
      let can = touch[f];
      if (can === need[f]) continue;
      for (const nb of nbs[f]) if (mark[nb] === stamp) can++;
      if (can < need[f]) return false;
    }
    return true;
  };

  const dfs = (cur: number) => {
    if (++nodes > budget) {
      stopped = true;
      return;
    }
    if (!viable(cur)) return;
    for (const nb of nbs[cur]) {
      if (stopped) return;
      if (nb === hive) {
        if (
          path.length >= MIN_LOOP &&
          path[1] < path[path.length - 1] &&
          flowerCells.every((f) => touch[f] === need[f]) &&
          accept(path.slice())
        ) {
          stopped = true;
        }
        continue;
      }
      if (on[nb] || cells[nb] !== ".") continue;
      on[nb] = 1;
      path.push(nb);
      if (visit(nb, 1)) dfs(nb);
      visit(nb, -1);
      path.pop();
      on[nb] = 0;
    }
  };

  on[hive] = 1;
  if (visit(hive, 1)) dfs(hive);
  return { exhausted: nodes > budget, nodes: Math.min(nodes, budget) };
}

/**
 * Another satisfying loop whose cells differ from `avoid`, spending from the
 * shared budget. A loop through exactly the same cells in a different order
 * doesn't count: no flower can tell the two apart, and either one wins.
 */
function findOtherLoop(
  layout: ScoutLayout,
  avoid: ReadonlySet<number>,
  budget: { left: number },
): { alt: number[] | null; exhausted: boolean } {
  let alt: number[] | null = null;
  const result = searchLoops(layout, Math.min(budget.left, 40_000), (path) => {
    if (path.length === avoid.size && path.every((c) => avoid.has(c))) return false;
    alt = path;
    return true;
  });
  budget.left -= result.nodes;
  return { alt, exhausted: result.exhausted };
}

/** The stand-in size for a puzzle date: Monday is smallest, Saturday largest. */
export function sizeForDate(date: string): GenerateOptions {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  // Sun, Mon, Tue, Wed, Thu, Fri, Sat
  const sizes: Array<[number, number]> = [
    [7, 8],
    [5, 5],
    [6, 6],
    [7, 6],
    [7, 7],
    [8, 8],
    [9, 9],
  ];
  const [width, height] = sizes[Number.isNaN(day) ? 4 : day];
  return { width, height };
}
