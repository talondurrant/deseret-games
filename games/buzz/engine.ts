import type { GameRules } from "@/lib/games/playStore";
import { daysBetween } from "@/lib/games/date";
import { rngFrom, shuffle, type Rng } from "../shared/random";
import type { PuzzleContext } from "../types";
import { CHAINS, type BankChain, type BankSum } from "./chains";

/**
 * Buzz — word math against the clock.
 *
 * A puzzle is a chain: a key (one solved sum to start from: `human − adult =
 * baby`) and a run of sums to answer in order, each free to build on the
 * answers above it, so the chain wanders from its start to wherever the last
 * sum lands — from baby to bicep. Answers are typed into
 * a row of letter tiles, one per letter, so the reader always knows the
 * length. Each sum allows three tries: the first right answer scores 3, 2 or 1
 * by try, plus a level bonus that grows by one per sum down the run (see
 * `pointsFor`); a first miss shows the sum's hint, a second fills in the first letter
 * of each word, and a third fills in the answer for no points. Sums run from
 * easiest to hardest, and the harder ones use earlier answers as terms, so
 * each answer is context for the next. Every sum is reached; the puzzle ends
 * when the last is answered or filled in, and time is the shared clock.
 *
 * Server-safe: no React, no browser APIs.
 *
 * ## Payload (what admins author)
 *
 * ```json
 * { "key": { "sum": "human - adult", "answer": "baby" },
 *   "problems": [
 *     { "sum": "baby + cow", "answer": "calf", "hint": "It'll grow up to say moo." },
 *     { "sum": "king + house", "answer": "castle", "also": ["palace"], "hint": "…" }
 *   ] }
 * ```
 *
 * - `sum`: words joined by ` + ` or ` - ` (spaces around the operator, so
 *   hyphenated words survive). A term may be several words: `night light`.
 * - `answer`: letters and single spaces — it decides the tiles.
 * - `also`: other accepted spellings, with the same letter count per word.
 * - `hint`: shown after the first miss.
 */

export const MIN_PROBLEMS = 3;
export const MAX_PROBLEMS = 12;
/** Letters in an answer, spaces excluded — what fits one row of tiles. */
export const MAX_LETTERS = 14;
export const TRIES = 3;
/** Sums in a generated run: one per level, warm-up to hardest. */
export const RUN_LENGTH = 5;

/** The level bonus for the sum at `index`: nothing on the first, one more each sum after. */
export const bonusFor = (index: number) => index;

/**
 * Points for the sum at `index`, answered on try `tried` (1–3), or 0 if it was
 * filled in: 3, 2 or 1 by try, plus the level bonus. A first-try fifth sum is
 * worth 7.
 */
export const pointsFor = (tried: number, index: number) =>
  tried >= 1 && tried <= TRIES ? TRIES + 1 - tried + bonusFor(index) : 0;

/** The most a run can score: every sum on the first try. */
export const maxScore = (sums: number) =>
  Array.from({ length: sums }, (_, i) => pointsFor(1, i)).reduce((a, b) => a + b, 0);

// --- Types -------------------------------------------------------------------

export interface BuzzPayloadProblem {
  sum: string;
  answer: string;
  also?: string[];
  hint?: string;
}

export interface BuzzPayload {
  key: { sum: string; answer: string };
  problems: BuzzPayloadProblem[];
}

export interface Term {
  op: "+" | "-";
  word: string;
}

export interface BuzzProblem {
  terms: Term[];
  /** Normalised: lowercase letters and single spaces. Drives the tiles. */
  answer: string;
  /** Every accepted answer as bare letters, `answer` first. */
  accept: string[];
  hint: string;
}

export interface BuzzPuzzle {
  gameId: string;
  date: string;
  edition: number;
  key: { terms: Term[]; answer: string };
  problems: BuzzProblem[];
}

export interface BuzzBoard {
  /** For each finished sum, in order: the try it was answered on (1–3), or 0 if filled in. */
  results: number[];
  /** Wrong guesses on the current sum, as bare letters. */
  misses: string[];
  score: number;
  /** What the last counted guess did, for the board's feedback line. */
  last: { kind: "right" | "wrong" | "reveal"; problem: number } | null;
}

/** One guess, as typed. */
export interface BuzzMove {
  guess: string;
}

// --- Words --------------------------------------------------------------------

/** Lowercase, letters and single spaces only. */
export const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Letters only: what a guess is compared on. */
export const lettersOf = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

/** Letter count per word: "home run" → [4, 3]. */
export const shapeOf = (answer: string) => answer.split(" ").map((w) => w.length);

/**
 * The tiles a reader sees after their second miss: the first letter of each
 * word, by letter index (spaces excluded).
 */
export function givenLetters(answer: string): Map<number, string> {
  const given = new Map<number, string>();
  let i = 0;
  for (const word of answer.split(" ")) {
    given.set(i, word[0]);
    i += word.length;
  }
  return given;
}

/** Letters shown before the reader types, for a sum with `misses` misses. */
export const lettersShown = (problem: BuzzProblem, misses: number) =>
  misses >= 2 ? givenLetters(problem.answer) : new Map<number, string>();

/** Parse "king - man + woman". Throws a readable error. */
export function parseSum(sum: string): Term[] {
  const text = sum.replace(/[−–—]/g, "-").replace(/\s+/g, " ").trim();
  if (!text) throw new Error("is empty");
  const parts = text.split(/ ([+-]) /);
  const terms: Term[] = [{ op: "+", word: parts[0] }];
  for (let i = 1; i < parts.length; i += 2) terms.push({ op: parts[i] as "+" | "-", word: parts[i + 1] });
  for (const t of terms) {
    t.word = t.word.trim();
    if (!t.word || /^[+-]|[+-]$/.test(t.word)) {
      throw new Error(`has a stray operator — put spaces around + and - ("${sum}")`);
    }
  }
  if (terms.length < 2) throw new Error(`needs at least two terms joined by + or - ("${sum}")`);
  return terms;
}

/** How a sum reads: "king − man + woman". */
export const sumText = (terms: Term[]) =>
  terms.map((t, i) => (i === 0 ? t.word : `${t.op === "-" ? "−" : "+"} ${t.word}`)).join(" ");

export type Verdict = "right" | "wrong" | "short" | "repeat";

/** Judge a guess against the current sum, without changing anything. */
export function judge(problem: BuzzProblem, misses: readonly string[], guess: string): Verdict {
  const letters = lettersOf(guess);
  if (letters.length !== problem.accept[0].length) return "short";
  if (problem.accept.includes(letters)) return "right";
  if (misses.includes(letters)) return "repeat";
  return "wrong";
}

// --- Validation and parsing --------------------------------------------------

function parseAnswer(raw: unknown, where: string): string {
  if (typeof raw !== "string" || !normalise(raw)) throw new Error(`${where}: the answer is missing`);
  const answer = normalise(raw);
  if (answer !== raw.toLowerCase().trim().replace(/\s+/g, " ")) {
    throw new Error(`${where}: the answer may only use letters and spaces ("${raw}")`);
  }
  if (lettersOf(answer).length > MAX_LETTERS) {
    throw new Error(`${where}: "${answer}" is too long — answers fit ${MAX_LETTERS} letters`);
  }
  return answer;
}

function parseProblem(raw: unknown, where: string): BuzzProblem {
  if (!raw || typeof raw !== "object") throw new Error(`${where} must be an object with sum and answer`);
  const p = raw as Record<string, unknown>;
  if (typeof p.sum !== "string") throw new Error(`${where}: the sum is missing`);
  let terms: Term[];
  try {
    terms = parseSum(p.sum);
  } catch (err) {
    throw new Error(`${where}: the sum ${(err as Error).message}`);
  }
  const answer = parseAnswer(p.answer, where);
  const shape = shapeOf(answer).join(",");
  const also = p.also === undefined ? [] : p.also;
  if (!Array.isArray(also)) throw new Error(`${where}: \`also\` must be a list of spellings`);
  const accept = [lettersOf(answer)];
  for (const alt of also) {
    if (typeof alt === "string" && !alt.trim()) continue;
    const spelling = parseAnswer(alt, where);
    if (shapeOf(spelling).join(",") !== shape) {
      throw new Error(`${where}: "${spelling}" doesn't fit the tiles for "${answer}" — same letters per word`);
    }
    if (!accept.includes(lettersOf(spelling))) accept.push(lettersOf(spelling));
  }
  const hint = typeof p.hint === "string" ? p.hint.trim() : "";
  if (p.hint !== undefined && typeof p.hint !== "string") throw new Error(`${where}: the hint must be text`);
  if (!hint) throw new Error(`${where}: add a hint — it's what a reader sees after a miss`);
  return { terms, answer, accept, hint };
}

/** Validate an authored payload. Throws with a message the admin shows verbatim. */
export function parseBuzzPuzzle(raw: unknown, ctx: PuzzleContext): BuzzPuzzle {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Puzzle must be an object with a key and problems");
  }
  const p = raw as Record<string, unknown>;
  if (!p.key || typeof p.key !== "object") throw new Error("The key — the solved sum shown first — is missing");
  const k = p.key as Record<string, unknown>;
  let keyTerms: Term[];
  try {
    keyTerms = parseSum(String(k.sum ?? ""));
  } catch (err) {
    throw new Error(`Key: the sum ${(err as Error).message}`);
  }
  const keyAnswer = parseAnswer(k.answer, "Key");

  if (!Array.isArray(p.problems)) throw new Error("`problems` must be a list of sums");
  if (p.problems.length < MIN_PROBLEMS || p.problems.length > MAX_PROBLEMS) {
    throw new Error(`A run needs ${MIN_PROBLEMS} to ${MAX_PROBLEMS} sums (got ${p.problems.length})`);
  }
  const problems = p.problems.map((item, i) => parseProblem(item, `Sum ${i + 1}`));

  return {
    gameId: ctx.gameId,
    date: ctx.date,
    edition: ctx.edition,
    key: { terms: keyTerms, answer: keyAnswer },
    problems,
  };
}

// --- Rules --------------------------------------------------------------------

export const buzzRules: GameRules<BuzzPuzzle, BuzzBoard, BuzzMove> = {
  gameId: "buzz",
  version: 2,

  createBoard() {
    return { results: [], misses: [], score: 0, last: null };
  },

  applyMove(board, move, puzzle) {
    const index = board.results.length;
    const problem = puzzle.problems[index];
    if (!problem || typeof move?.guess !== "string") return;
    const verdict = judge(problem, board.misses, move.guess);
    // Wrong lengths and repeats aren't tries; the board never sends them.
    if (verdict === "short" || verdict === "repeat") return;

    if (verdict === "right") {
      const tried = board.misses.length + 1;
      board.results.push(tried);
      board.score += pointsFor(tried, index);
      board.misses = [];
      board.last = { kind: "right", problem: index };
    } else {
      board.misses.push(lettersOf(move.guess));
      if (board.misses.length < TRIES) {
        board.last = { kind: "wrong", problem: index };
        return;
      }
      board.results.push(0);
      board.misses = [];
      board.last = { kind: "reveal", problem: index };
    }
    if (board.results.length === puzzle.problems.length) return "won";
  },

  progress(board, puzzle) {
    return { done: board.results.length, total: puzzle.problems.length };
  },

  summary(board, puzzle) {
    const max = maxScore(puzzle.problems.length);
    const firstTry = board.results.filter((tried) => tried === 1).length;
    return {
      stats: [
        { label: "Score", value: `${board.score}/${max}` },
        { label: "First try", value: `${firstTry}/${puzzle.problems.length}` },
      ],
      versus: { label: "Score", value: board.score, unit: "pts" },
      // The path stays off the share text: it would give the answers away.
      caption: [puzzle.key.answer, ...puzzle.problems.map((p) => p.answer)].join(" → "),
      share: [`🐝 From ${puzzle.key.answer} · ${board.score}/${max}`, board.results.map((tried) => SHARE_TILE[tried]).join("")],
    };
  },
};

/** Share-text tile per sum, by the try it was answered on; filled in is black. */
const SHARE_TILE = ["⬛", "🟨", "🟧", "🟥"];

// --- Chaining and the generator ------------------------------------------------

/**
 * The earlier answers a sum uses as terms — the context it builds on. `earlier`
 * is every answer on screen before it: the key's, then each previous sum's.
 */
export function buildsOn(terms: Term[], earlier: readonly string[]): string[] {
  const shown = new Set(earlier.map(normalise));
  return terms.map((t) => normalise(t.word)).filter((w) => shown.has(w));
}

/**
 * A run of five sums from a bank chain, one per level, easiest first. A sum
 * that uses another bank answer as a term is only dealt once that answer has
 * been, so the context is always on screen above it. Each level's options are
 * tried in a seeded order, backing up a level when a choice leaves the next
 * with nothing it can build on.
 */
export function generateBuzz(rng: Rng, chain: BankChain): BuzzPayload {
  const answers = new Set(chain.sums.map((s) => normalise(s.answer)));
  const needs = new Map(
    chain.sums.map((s) => [s, parseSum(s.sum).map((t) => normalise(t.word)).filter((w) => answers.has(w))]),
  );
  const levels = Array.from({ length: RUN_LENGTH }, (_, i) =>
    shuffle(rng, chain.sums.filter((s) => s.level === i + 1)),
  );

  const run: BankSum[] = [];
  const deal = (level: number): boolean => {
    if (level === RUN_LENGTH) return true;
    const dealt = new Set(run.map((s) => normalise(s.answer)));
    for (const sum of levels[level]) {
      if (dealt.has(normalise(sum.answer))) continue;
      if (!needs.get(sum)!.every((w) => dealt.has(w))) continue;
      run.push(sum);
      if (deal(level + 1)) return true;
      run.pop();
    }
    return false;
  };
  if (!deal(0)) throw new Error(`Buzz chain "${chain.name}" can't make a full run`);

  return {
    key: { ...chain.key },
    problems: run.map(({ sum, answer, also, hint }) => ({ sum, answer, hint, ...(also ? { also } : {}) })),
  };
}

/**
 * Today's chain. The bank is dealt round in one fixed shuffled order, so a
 * chain comes back only after every other has had a day. The run drawn from it
 * still changes each time round, since the sums are picked by the date's seed.
 */
export function chainForDate(date: string): BankChain {
  const day = Math.max(0, daysBetween("2026-01-01", date));
  const order = shuffle(rngFrom("buzz:chains"), CHAINS.map((_, i) => i));
  return CHAINS[order[day % CHAINS.length]];
}
