"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePlay, type PlayStatus } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
import BoardFrame from "../shared/BoardFrame";
import {
  judge,
  lettersOf,
  lettersShown,
  TRIES,
  bonusFor,
  maxScore,
  pointsFor,
  type BuzzBoard,
  type BuzzMove,
  type BuzzPuzzle,
} from "./engine";
import { ActiveSum, SumLine, SUMS_CSS } from "./Sums";

/** What a right answer earns, by the try it took. Picked by sum number so it varies. */
const PRAISE: Record<number, string[]> = {
  1: ["Buzzing!", "Sweet as honey.", "Straight to it.", "Right on the beeline."],
  2: ["Got it.", "There it is.", "Second time's the charm."],
  3: ["Just in time.", "Phew — got there.", "Down to the wire."],
};

/**
 * The Buzz board: the key and every sum as a grid of letter-tile rows, with
 * the sum being answered drawn large. Typing goes into a real (invisible)
 * text input laid over the tiles, so phone keyboards, autofill-off and paste
 * all behave; only a full row is sent to the store as a guess.
 */
export default function BuzzBoardView({ config, puzzle: rawPuzzle }: BoardProps) {
  const puzzle = rawPuzzle as BuzzPuzzle;
  const board = usePlay<BuzzBoard, BuzzMove, BuzzBoard>((s) => s.board);
  const status = usePlay<BuzzBoard, BuzzMove, PlayStatus>((s) => s.status);
  const play = usePlay<BuzzBoard, BuzzMove, (m: BuzzMove) => void>((s) => s.play);

  const [typed, setTyped] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  /** The sum finished by this visit's last guess, so only it pops. */
  const [fresh, setFresh] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  const done = status === "won" || status === "lost";
  const index = board.results.length;
  const problem = done ? undefined : puzzle.problems[index];
  const total = puzzle.problems.length;

  // Letters the game has filled in, and the free tiles the reader types into.
  const shown = problem ? lettersShown(problem, board.misses.length) : new Map<number, string>();
  const length = problem ? lettersOf(problem.answer).length : 0;
  const free = Array.from({ length }, (_, i) => i).filter((i) => !shown.has(i));
  const letters: Array<string | undefined> = Array.from({ length }, (_, i) => shown.get(i));
  free.forEach((slot, k) => (letters[slot] = typed[k]));
  const guess = letters.map((l) => l ?? "").join("");

  // After a guess: bring the next row into view and keep the keyboard up. Not
  // on first load — the how-to sheet may be open, and a phone keyboard would
  // cover it; the reader's first tap or keystroke focuses the tiles instead.
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current) {
      settled.current = true;
      return;
    }
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (!done) inputRef.current?.focus({ preventScroll: true });
  }, [index, board.misses.length, done]);

  // A letter typed anywhere on the page goes to the tiles, unless a sheet is
  // open or another field has focus.
  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
      const target = e.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
      if (document.querySelector('[aria-modal="true"], [role="dialog"]')) return;
      inputRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [done]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!problem || done) return;
    const verdict = judge(problem, board.misses, guess);
    if (verdict === "short") return setNotice("Fill every tile, then buzz in.");
    if (verdict === "repeat") return setNotice("You tried that one already.");
    setTyped("");
    setNotice(null);
    if (verdict === "right" || board.misses.length + 1 >= TRIES) setFresh(index);
    play({ guess });
  };

  const max = maxScore(total);
  const last = board.last;
  const lastProblem = last ? puzzle.problems[last.problem] : undefined;
  const hint = done
    ? `All ${total} sums in — ${board.score} of ${max} points.`
    : notice
      ? notice
      : last?.kind === "right" && lastProblem
        ? praiseLine(board.results[last.problem], last.problem)
        : last?.kind === "reveal" && lastProblem
          ? `It was “${lastProblem.answer}.” No points — on to the next.`
          : last?.kind === "wrong" && board.misses.length === 1
            ? "Not quite — here's a hint."
            : last?.kind === "wrong"
              ? "Still no — the first letter's in. Last try."
              : "Type the answer in the tiles, then press Enter.";

  return (
    <BoardFrame
      config={config}
      headline={
        done ? `From ${puzzle.key.answer} to ${puzzle.problems[total - 1].answer}` : `From ${puzzle.key.answer}…`
      }
      sub={done ? "Every sum answered" : index === total - 1 ? `Sum ${total} of ${total} — the hardest` : `Sum ${index + 1} of ${total}`}
      stats={[
        ["Score", board.score],
        ["Sums", `${index}/${total}`],
      ]}
      hint={hint}
      controls={
        <>
          <button
            type="button"
            onClick={() => {
              setTyped("");
              setNotice(null);
              inputRef.current?.focus();
            }}
            disabled={done || typed.length === 0}
            className="btn btn-outline flex-1 lg:flex-none lg:px-[26px]"
            style={{ height: 50 }}
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => submit()}
            disabled={done || typed.length < free.length}
            className="btn btn-primary flex-1 lg:flex-none lg:px-[26px]"
            style={{ height: 50 }}
          >
            Buzz in
          </button>
        </>
      }
    >
      <style>{SUMS_CSS}</style>
      <div
        className="flex h-full flex-col gap-1.5 overflow-y-auto"
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        <SumLine terms={puzzle.key.terms} answer={puzzle.key.answer} state="key" label="Key" />
        {puzzle.problems.map((p, i) => {
          if (i === index && problem) {
            return (
              <div key={i} ref={activeRef} className="my-1">
                <ActiveSum
                  terms={p.terms}
                  answer={p.answer}
                  letters={letters}
                  given={new Set(shown.keys())}
                  caret={free[typed.length]}
                  misses={board.misses}
                  hint={board.misses.length > 0 ? p.hint : undefined}
                  width={300}
                  shake={board.misses.length}
                  worth={pointsFor(board.misses.length + 1, i)}
                >
                  <form onSubmit={submit} className="absolute inset-0">
                    <input
                      ref={inputRef}
                      value={typed}
                      onChange={(e) => {
                        setNotice(null);
                        setTyped(lettersOf(e.target.value).slice(0, free.length));
                      }}
                      aria-label={`Answer to sum ${i + 1}: ${length} letters`}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      className="absolute inset-0 h-full w-full cursor-text opacity-0"
                      // 16px keeps iOS from zooming the page on focus.
                      style={{ fontSize: 16 }}
                    />
                  </form>
                </ActiveSum>
              </div>
            );
          }
          const finished = i < index;
          return (
            <SumLine
              key={i}
              terms={p.terms}
              answer={p.answer}
              state={!finished ? "ahead" : board.results[i] > 0 ? "earned" : "revealed"}
              points={finished ? pointsFor(board.results[i], i) : undefined}
              label={String(i + 1)}
              fresh={fresh === i}
            />
          );
        })}
      </div>
    </BoardFrame>
  );
}

/** "Sweet as honey. +7 (3 + 4 level bonus)" */
function praiseLine(tried: number, at: number) {
  const lines = PRAISE[tried] ?? PRAISE[TRIES];
  const bonus = bonusFor(at);
  const points = pointsFor(tried, at);
  return `${lines[at % lines.length]} +${points}${bonus ? ` (${points - bonus} + ${bonus} level bonus)` : ""}`;
}
