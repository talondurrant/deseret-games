import type { GameRules } from "@/lib/games/playStore";
import type { PuzzleContext } from "../types";
import { randInt, shuffle, type Rng } from "../shared/random";

/**
 * Hive — close the walls of a grid until every cell is a sealed comb.
 *
 * The grid is W×H square cells. The outer border is always walled. Each
 * interior wall (the edge between two adjacent cells) is open or closed. A
 * click closes one open wall. Whenever a cell has three closed sides, its
 * fourth closes by itself, which can tip a neighbour over, and so on. A cell
 * with all four sides closed is filled with honey; the puzzle is won when every
 * wall is closed. Fewer clicks is better, and par is computed exactly (see
 * `parOf`).
 *
 * Score rewards chains: every cell a click seals, directly or through the
 * cascade it sets off, is one link, and the nth link of a chain is worth
 * `CHAIN_STEP × n` (see `chainPoints`). Saving loops up for one big cascade
 * outscores sealing cells one at a time. Cells the starting layout already
 * fills score nothing.
 *
 * Server-safe: no React, no browser APIs.
 *
 * ## Payload (what admins author)
 *
 * ```json
 * { "width": 4, "height": 3,
 *   "h": ["1001", "0110"],
 *   "v": ["010", "001", "100"] }
 * ```
 *
 * - `width`, `height`: whole numbers, MIN_SIZE..MAX_SIZE.
 * - `h`: walls between vertically adjacent cells (the horizontal lines).
 *   `height - 1` strings of `width` characters; `h[r][c]` is the wall under
 *   cell (r, c).
 * - `v`: walls between horizontally adjacent cells (the vertical lines).
 *   `height` strings of `width - 1` characters; `v[r][c]` is the wall to the
 *   right of cell (r, c).
 * - `'1'` means closed, `'0'` open. The outer border is implicit.
 *
 * ## Edge ids
 *
 * Interior walls are numbered once for the whole engine: the `h` walls first,
 * row-major (`r * W + c`), then the `v` walls, row-major
 * (`hCount + r * (W - 1) + c`). Moves and board state use these ids.
 */

export const MIN_SIZE = 3;
export const MAX_SIZE = 10;

/** Points for the first cell of a chain; the nth cell is worth n times this. */
export const CHAIN_STEP = 10;

/** Points for one click that seals `cells` cells: 10, 30, 60, 100, … */
export const chainPoints = (cells: number) => (CHAIN_STEP * cells * (cells + 1)) / 2;

// --- Types -------------------------------------------------------------------

/** The authored payload, as stored. */
export interface HivePayload {
  width: number;
  height: number;
  h: string[];
  v: string[];
}

export interface HivePuzzle {
  gameId: string;
  date: string;
  edition: number;
  width: number;
  height: number;
  /** Authored starting walls, one '0'/'1' per edge id. Not yet settled. */
  walls: string;
  /** Minimum clicks to win, computed from the settled start. */
  par: number;
}

export interface HiveBoard {
  /** One entry per edge id: 1 closed, 0 open. */
  closed: number[];
  /** Clicks that closed a wall. */
  clicks: number;
  /** Chain points so far. */
  score: number;
  /** Cells sealed by the most recent click. */
  lastChain: number;
  /** Most cells any one click has sealed. */
  bestChain: number;
}

/** Close the wall with this edge id. */
export interface HiveMove {
  e: number;
}

/** One beat of the cascade animation: walls that closed, cells that filled. */
export interface CascadeStep {
  edges: number[];
  cells: number[];
}

// --- Geometry ----------------------------------------------------------------

export interface Geometry {
  width: number;
  height: number;
  hCount: number;
  edgeCount: number;
  cellCount: number;
  /** Per edge: the two cells it separates. */
  ends: Array<[number, number]>;
  /** Per cell: its interior edges (2 to 4). Border sides are never listed. */
  sides: number[][];
}

const geometryCache = new Map<string, Geometry>();

export function geometry(width: number, height: number): Geometry {
  const key = `${width}x${height}`;
  const hit = geometryCache.get(key);
  if (hit) return hit;

  const hCount = (height - 1) * width;
  const vCount = height * (width - 1);
  const cellCount = width * height;
  const ends: Array<[number, number]> = [];
  const sides: number[][] = Array.from({ length: cellCount }, () => []);

  for (let r = 0; r < height - 1; r++) {
    for (let c = 0; c < width; c++) {
      const e = ends.length;
      const a = r * width + c;
      const b = a + width;
      ends.push([a, b]);
      sides[a].push(e);
      sides[b].push(e);
    }
  }
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width - 1; c++) {
      const e = ends.length;
      const a = r * width + c;
      const b = a + 1;
      ends.push([a, b]);
      sides[a].push(e);
      sides[b].push(e);
    }
  }

  const geo = { width, height, hCount, edgeCount: hCount + vCount, cellCount, ends, sides };
  geometryCache.set(key, geo);
  return geo;
}

/** Where an edge sits, for drawing: orientation and the cell above / left of it. */
export function edgeLocation(geo: Geometry, e: number) {
  if (e < geo.hCount) {
    return { kind: "h" as const, r: Math.floor(e / geo.width), c: e % geo.width };
  }
  const i = e - geo.hCount;
  return { kind: "v" as const, r: Math.floor(i / (geo.width - 1)), c: i % (geo.width - 1) };
}

const openSides = (geo: Geometry, closed: ArrayLike<number>, cell: number) => {
  let n = 0;
  for (const e of geo.sides[cell]) if (!closed[e]) n++;
  return n;
};

export const isFilled = (geo: Geometry, closed: ArrayLike<number>, cell: number) =>
  openSides(geo, closed, cell) === 0;

export function filledCount(geo: Geometry, closed: ArrayLike<number>): number {
  let n = 0;
  for (let cell = 0; cell < geo.cellCount; cell++) if (isFilled(geo, closed, cell)) n++;
  return n;
}

// --- Closing and the cascade ------------------------------------------------

/**
 * Run the cascade outward from `frontier` cells, mutating `closed`. Each wave
 * closes the last open side of every frontier cell that has exactly one left,
 * all at once; the cells those walls touch are the next frontier.
 */
function cascade(
  geo: Geometry,
  closed: number[],
  frontier: Iterable<number>,
  steps: CascadeStep[],
): void {
  let cells = new Set(frontier);
  while (cells.size) {
    const wave = new Set<number>();
    for (const cell of cells) {
      if (openSides(geo, closed, cell) !== 1) continue;
      for (const e of geo.sides[cell]) if (!closed[e]) wave.add(e);
    }
    if (!wave.size) return;
    const touched = new Set<number>();
    for (const e of wave) {
      closed[e] = 1;
      touched.add(geo.ends[e][0]);
      touched.add(geo.ends[e][1]);
    }
    const filled = [...touched].filter((cell) => isFilled(geo, closed, cell));
    steps.push({ edges: [...wave], cells: filled });
    cells = touched;
  }
}

/**
 * Close wall `e` and everything it sets off, mutating `closed`. Returns the
 * sequence for the board to animate: step 0 is the click itself, each later
 * step one wave of automatic closures. Closing an already-closed wall does
 * nothing and returns no steps.
 */
export function closeWall(geo: Geometry, closed: number[], e: number): CascadeStep[] {
  if (closed[e]) return [];
  closed[e] = 1;
  const [a, b] = geo.ends[e];
  const steps: CascadeStep[] = [
    { edges: [e], cells: [a, b].filter((cell) => isFilled(geo, closed, cell)) },
  ];
  cascade(geo, closed, [a, b], steps);
  return steps;
}

/** How many cells a click's cascade sealed: the length of its chain. */
export const sealedBy = (steps: CascadeStep[]) => steps.reduce((n, step) => n + step.cells.length, 0);

/** The cascade a click would trigger, without changing anything. */
export function cascadeFor(geo: Geometry, closed: ArrayLike<number>, e: number): CascadeStep[] {
  return closeWall(geo, Array.from(closed), e);
}

/** Close every wall the starting layout already forces. Mutates and returns `closed`. */
export function settle(geo: Geometry, closed: number[]): number[] {
  const all = Array.from({ length: geo.cellCount }, (_, i) => i);
  cascade(geo, closed, all, []);
  return closed;
}

// --- Par -----------------------------------------------------------------------

/**
 * Minimum clicks to fill every cell from this (settled or not) position.
 *
 * Take the graph whose nodes are cells and whose edges are the open walls.
 * The answer is its cyclomatic number, m − n + c: open walls minus cells plus
 * connected components, where a filled cell is a component on its own.
 *
 * Why it's a lower bound: closure is monotone and order-independent, so all
 * that matters is which walls you click. An automatic closure happens to a
 * cell's last open wall, and in any component the very last wall to close
 * finishes two cells at once. So of a component's m walls, at most n − 1 can
 * close automatically, and at least m − n + 1 must be clicked.
 *
 * Why it's achievable: click the walls outside a spanning tree (a co-tree).
 * What remains is a forest, and a tree always has a leaf cell with one open
 * wall, so it cascades away completely from its leaves.
 *
 * The consequence for play: a click on a wall that lies on a cycle lowers par
 * by one (it's an optimal move). A click on a bridge — a wall on no cycle —
 * splits a component in two and leaves par unchanged: a wasted click. That's
 * where the skill is. The same accounting shows the cascade itself never
 * changes par (each auto-closure removes one wall and adds one component).
 */
export function parOf(geo: Geometry, closed: ArrayLike<number>): number {
  const parent = Array.from({ length: geo.cellCount }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let open = 0;
  let components = geo.cellCount;
  for (let e = 0; e < geo.edgeCount; e++) {
    if (closed[e]) continue;
    open++;
    const a = find(geo.ends[e][0]);
    const b = find(geo.ends[e][1]);
    if (a !== b) {
      parent[a] = b;
      components--;
    }
  }
  return open - geo.cellCount + components;
}

/**
 * Open walls that lie on no cycle — clicking one wastes a click. Tarjan's
 * bridge-finding over the open-wall graph.
 */
export function bridges(geo: Geometry, closed: ArrayLike<number>): number[] {
  const order = new Array<number>(geo.cellCount).fill(-1);
  const low = new Array<number>(geo.cellCount).fill(0);
  const out: number[] = [];
  let time = 0;

  const visit = (cell: number, via: number) => {
    order[cell] = low[cell] = time++;
    for (const e of geo.sides[cell]) {
      if (closed[e] || e === via) continue;
      const [a, b] = geo.ends[e];
      const next = a === cell ? b : a;
      if (order[next] === -1) {
        visit(next, e);
        low[cell] = Math.min(low[cell], low[next]);
        if (low[next] > order[cell]) out.push(e);
      } else {
        low[cell] = Math.min(low[cell], order[next]);
      }
    }
  };
  for (let cell = 0; cell < geo.cellCount; cell++) if (order[cell] === -1) visit(cell, -1);
  return out.sort((x, y) => x - y);
}

// --- Payload <-> walls ------------------------------------------------------------

export function wallsFromPayload(p: HivePayload): string {
  return p.h.join("") + p.v.join("");
}

export function payloadFromWalls(width: number, height: number, walls: ArrayLike<number | string>): HivePayload {
  const geo = geometry(width, height);
  const bit = (e: number) => (walls[e] === 1 || walls[e] === "1" ? "1" : "0");
  const h: string[] = [];
  for (let r = 0; r < height - 1; r++) {
    let row = "";
    for (let c = 0; c < width; c++) row += bit(r * width + c);
    h.push(row);
  }
  const v: string[] = [];
  for (let r = 0; r < height; r++) {
    let row = "";
    for (let c = 0; c < width - 1; c++) row += bit(geo.hCount + r * (width - 1) + c);
    v.push(row);
  }
  return { width, height, h, v };
}

const toClosed = (walls: string) => Array.from(walls, (ch) => (ch === "1" ? 1 : 0));

/** Facts about a layout, for the editor's readout and the generator's scoring. */
export function analyse(width: number, height: number, walls: string) {
  const geo = geometry(width, height);
  const closed = settle(geo, toClosed(walls));
  const authoredClosed = [...walls].filter((ch) => ch === "1").length;
  return {
    geo,
    settled: closed,
    par: parOf(geo, closed),
    bridges: bridges(geo, closed),
    prefilled: filledCount(geo, closed),
    authoredClosed,
    solved: closed.every(Boolean),
  };
}

/**
 * Validate an authored payload. Throws with a message the admin shows
 * verbatim. Returns the payload normalised plus its analysis.
 */
export function validatePayload(raw: unknown): HivePayload {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Puzzle must be an object with width, height, h and v");
  }
  const p = raw as Record<string, unknown>;
  for (const key of ["width", "height"] as const) {
    const n = p[key];
    if (typeof n !== "number" || !Number.isInteger(n)) {
      throw new Error(`\`${key}\` must be a whole number`);
    }
    if (n < MIN_SIZE || n > MAX_SIZE) {
      throw new Error(`\`${key}\` must be between ${MIN_SIZE} and ${MAX_SIZE} (got ${n})`);
    }
  }
  const width = p.width as number;
  const height = p.height as number;

  const rows = (key: "h" | "v", count: number, length: number, what: string) => {
    const value = p[key];
    if (!Array.isArray(value)) throw new Error(`\`${key}\` must be a list of strings (${what})`);
    if (value.length !== count) {
      throw new Error(`\`${key}\` needs ${count} rows for a ${width}×${height} grid (got ${value.length})`);
    }
    value.forEach((row, i) => {
      if (typeof row !== "string") throw new Error(`\`${key}[${i}]\` must be a string of 0s and 1s`);
      if (row.length !== length) {
        throw new Error(`\`${key}[${i}]\` must be ${length} characters long (got ${row.length})`);
      }
      if (!/^[01]*$/.test(row)) throw new Error(`\`${key}[${i}]\` may only contain 0 (open) and 1 (closed)`);
    });
    return value as string[];
  };
  const h = rows("h", height - 1, width, "walls between rows");
  const v = rows("v", height, width - 1, "walls between columns");
  return { width, height, h, v };
}

export function parseHivePuzzle(raw: unknown, ctx: PuzzleContext): HivePuzzle {
  const payload = validatePayload(raw);
  const walls = wallsFromPayload(payload);
  if (!walls.includes("0")) throw new Error("Every wall is already closed — open some walls to make a puzzle");
  const facts = analyse(payload.width, payload.height, walls);
  if (facts.solved) {
    throw new Error(
      "This layout fills itself: every cell seals up before the first click. Open more walls so loops form.",
    );
  }
  return {
    gameId: ctx.gameId,
    date: ctx.date,
    edition: ctx.edition,
    width: payload.width,
    height: payload.height,
    walls,
    par: facts.par,
  };
}

// --- Rules --------------------------------------------------------------------

export function hiveRules(gameId: string): GameRules<HivePuzzle, HiveBoard, HiveMove> {
  return {
    gameId,
    version: 2,

    createBoard(puzzle) {
      const geo = geometry(puzzle.width, puzzle.height);
      return { closed: settle(geo, toClosed(puzzle.walls)), clicks: 0, score: 0, lastChain: 0, bestChain: 0 };
    },

    applyMove(board, move, puzzle) {
      const geo = geometry(puzzle.width, puzzle.height);
      const e = move?.e;
      if (!Number.isInteger(e) || e < 0 || e >= geo.edgeCount || board.closed[e]) return;
      // `board.closed` is an Immer draft; closeWall only indexes and assigns.
      const chain = sealedBy(closeWall(geo, board.closed, e));
      board.clicks += 1;
      board.score += chainPoints(chain);
      board.lastChain = chain;
      board.bestChain = Math.max(board.bestChain, chain);
      if (board.closed.every(Boolean)) return "won";
    },

    progress(board, puzzle) {
      const geo = geometry(puzzle.width, puzzle.height);
      return { done: filledCount(geo, board.closed), total: geo.cellCount };
    },

    summary(board, puzzle) {
      const over = board.clicks - puzzle.par;
      const verdict = over <= 0 ? "🍯 Perfect comb" : `🍯 +${over} over par`;
      return {
        stats: [
          { label: "Score", value: String(board.score) },
          { label: "Moves / par", value: `${board.clicks}/${puzzle.par}` },
        ],
        versus: { label: "Score", value: board.score, unit: "pts" },
        share: [
          `⬢ ${board.score} pts · best chain ${board.bestChain}`,
          `${board.clicks} clicks · par ${puzzle.par} · ${verdict}`,
        ],
      };
    },
  };
}

// --- Generator -------------------------------------------------------------------

export interface GenerateOptions {
  width: number;
  height: number;
  /** Candidates to try; the best by `scoreLayout` wins. */
  candidates?: number;
}

/**
 * Average clicks wasted by a reader who clicks open walls at random — i.e. how
 * many bridges a careless player trips over, counting the ones that only
 * appear mid-game. The best single measure of how much skill a layout rewards.
 */
function randomPlayWaste(geo: Geometry, settled: number[], par: number, rng: Rng, runs: number): number {
  let total = 0;
  for (let run = 0; run < runs; run++) {
    const closed = settled.slice();
    let clicks = 0;
    for (;;) {
      const open: number[] = [];
      for (let e = 0; e < geo.edgeCount; e++) if (!closed[e]) open.push(e);
      if (!open.length) break;
      closeWall(geo, closed, open[randInt(rng, 0, open.length - 1)]);
      clicks++;
    }
    total += clicks - par;
  }
  return total / runs;
}

/**
 * A "rooms and doors" layout. Cells are grown into random rooms of a few cells;
 * walls inside a room start open, walls between rooms start closed, and a
 * random spanning tree of doors (one open wall each) joins the rooms, plus a
 * couple of extra doors. Every tree door is a bridge, a trap; an extra door
 * puts two doors on a loop, so neither is a trap until the other is closed —
 * a trap that only appears mid-game.
 */
function roomsLayout(rng: Rng, geo: Geometry): number[] {
  const room = new Array<number>(geo.cellCount).fill(-1);
  const order = shuffle(rng, Array.from({ length: geo.cellCount }, (_, i) => i));
  let rooms = 0;
  for (const seed of order) {
    if (room[seed] !== -1) continue;
    const id = rooms++;
    const size = randInt(rng, 3, 7);
    room[seed] = id;
    const members = [seed];
    while (members.length < size) {
      const grow: number[] = [];
      for (const cell of members) {
        for (const e of geo.sides[cell]) {
          const [a, b] = geo.ends[e];
          const next = a === cell ? b : a;
          if (room[next] === -1) grow.push(next);
        }
      }
      if (!grow.length) break;
      const next = grow[randInt(rng, 0, grow.length - 1)];
      room[next] = id;
      members.push(next);
    }
  }

  const closed = new Array<number>(geo.edgeCount).fill(0);
  const doors: number[] = [];
  for (let e = 0; e < geo.edgeCount; e++) {
    const [a, b] = geo.ends[e];
    if (room[a] !== room[b]) {
      closed[e] = 1;
      doors.push(e);
    }
  }
  // Kruskal over the room graph, in random order: tree doors, then extras.
  const parent = Array.from({ length: rooms }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const spare: number[] = [];
  for (const e of shuffle(rng, doors)) {
    const a = find(room[geo.ends[e][0]]);
    const b = find(room[geo.ends[e][1]]);
    if (a !== b) {
      parent[a] = b;
      closed[e] = 0;
    } else {
      spare.push(e);
    }
  }
  const extras = randInt(rng, 0, Math.max(1, Math.round(rooms / 4)));
  for (const e of spare.slice(0, extras)) closed[e] = 0;
  return closed;
}

/** Each interior wall closed independently with probability `density`. */
function scatterLayout(rng: Rng, geo: Geometry): number[] {
  const density = 0.2 + rng() * 0.35;
  return Array.from({ length: geo.edgeCount }, () => (rng() < density ? 1 : 0));
}

/**
 * Random starting walls that make a good puzzle. Candidates alternate between
 * rooms-and-doors layouts and plain scattered walls; each is settled and
 * scored on: how many clicks random play wastes (traps, including ones that
 * only appear mid-game), the trap walls visible at the start, par near a
 * size-appropriate target, and few pre-filled cells. A fully open grid has a
 * big par but no traps — every click is optimal — so the score rewards waste
 * far more than raw par.
 */
export function generateHive(rng: Rng, { width, height, candidates = 40 }: GenerateOptions): HivePayload {
  const geo = geometry(width, height);
  const cells = geo.cellCount;
  const targetPar = Math.max(3, Math.round(cells / 5));
  let best: { score: number; walls: string } | null = null;

  for (let i = 0; i < candidates; i++) {
    const layout = i % 4 === 3 ? scatterLayout(rng, geo) : roomsLayout(rng, geo);
    const walls = layout.join("");
    const facts = analyse(width, height, walls);
    if (facts.solved || facts.par < 2) continue;

    const waste = randomPlayWaste(geo, facts.settled, facts.par, rng, 6);
    // Par well off target is heavily penalised; inside ±30% it barely matters.
    const parMiss = Math.max(0, Math.abs(facts.par - targetPar) / targetPar - 0.3);
    const score = waste * 2 + facts.bridges.length - parMiss * cells - facts.prefilled * 0.3;
    if (!best || score > best.score) best = { score, walls };
  }

  // Practically unreachable; a fully open grid is always a valid puzzle.
  const walls = best?.walls ?? "0".repeat(geo.edgeCount);
  return payloadFromWalls(width, height, walls);
}

/** Puzzle size by weekday: Monday small, Saturday big, Sunday in between. */
export function sizeForDate(date: string): { width: number; height: number } {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const sizes: Array<[number, number]> = [
    [6, 6], // Sun
    [4, 4], // Mon
    [5, 5], // Tue
    [5, 6], // Wed
    [6, 6], // Thu
    [7, 7], // Fri
    [8, 8], // Sat
  ];
  const [width, height] = sizes[Number.isNaN(day) ? 4 : day];
  return { width, height };
}
