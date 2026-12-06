"use client";

import { useMemo, useState } from "react";
import { rngFrom } from "../shared/random";
import type { EditorProps } from "../types";
import {
  MAX_PROBLEMS,
  MIN_PROBLEMS,
  buildsOn,
  generateBuzz,
  lettersOf,
  parseBuzzPuzzle,
  type BuzzPayload,
  type BuzzPayloadProblem,
  type BuzzPuzzle,
} from "./engine";
import { SumLine, SUMS_CSS } from "./Sums";
import { CHAINS } from "./chains";

/** Whether the run's last sum uses none of the answers above it. */
function lastStandsAlone(puzzle: BuzzPuzzle) {
  const { key, problems } = puzzle;
  const last = problems[problems.length - 1];
  return buildsOn(last.terms, [key.answer, ...problems.slice(0, -1).map((p) => p.answer)]).length === 0;
}

const label = {
  fontFamily: "var(--font-ui)",
  fontWeight: 600,
  fontSize: 10.5,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  color: "var(--color-ink-2)",
};

const meta = { fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-ink-2)" };

const field = {
  height: 40,
  padding: "0 10px",
  border: "1px solid var(--hair-22)",
  borderRadius: 4,
  background: "var(--color-paper)",
  fontFamily: "var(--font-ui)",
  fontSize: 15,
  minWidth: 0,
};

const smallButton = { height: 34, padding: "0 10px", fontSize: 13 };

/** Whatever's stored, coerced into the shape the form edits. */
function asPayload(value: unknown): BuzzPayload {
  const v = (value && typeof value === "object" ? value : {}) as Partial<BuzzPayload>;
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  return {
    key: { sum: str(v.key?.sum), answer: str(v.key?.answer) },
    problems: Array.isArray(v.problems)
      ? v.problems.map((p) => ({
          sum: str(p?.sum),
          answer: str(p?.answer),
          hint: str(p?.hint),
          ...(Array.isArray(p?.also) && p.also.length ? { also: p.also.map(str) } : {}),
        }))
      : [],
  };
}

/**
 * Admin authoring for Buzz: the key the chain starts from, and the run of sums, each with
 * its answer, other accepted spellings and hint. Generate deals a run from the
 * chain bank to start from. The preview draws the run as the reader's grid and
 * shows what each sum builds on, since a run should get harder as it goes and
 * lean on its earlier answers.
 */
export default function BuzzEditor({ value, onChange }: EditorProps) {
  const payload = useMemo(() => asPayload(value), [value]);
  const [bankChain, setBankChain] = useState(0);

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, puzzle: parseBuzzPuzzle(payload, { gameId: "buzz", date: "2026-01-01", edition: 1 }) };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [payload]);

  const set = (next: Partial<BuzzPayload>) => onChange({ ...payload, ...next });
  const setProblem = (i: number, next: Partial<BuzzPayloadProblem>) =>
    set({ problems: payload.problems.map((p, j) => (j === i ? { ...p, ...next } : p)) });
  const move = (i: number, by: number) => {
    const list = payload.problems.slice();
    const [item] = list.splice(i, 1);
    list.splice(i + by, 0, item);
    set({ problems: list });
  };

  const generate = () =>
    onChange(generateBuzz(rngFrom(Math.floor(Math.random() * 2 ** 32)), CHAINS[bankChain]));

  return (
    <div className="grid gap-5">
      <style>{SUMS_CSS}</style>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1">
          <span style={label}>From the bank</span>
          <select value={bankChain} onChange={(e) => setBankChain(Number(e.target.value))} style={{ ...field, height: 44 }}>
            {CHAINS.map((c, i) => (
              <option key={c.name} value={i}>
                {c.name} — from {c.key.answer}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary" style={{ height: 44, padding: "0 20px" }} onClick={generate}>
          Generate
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
        <label className="grid gap-1">
          <span style={label}>Key sum</span>
          <input
            style={field}
            value={payload.key.sum}
            onChange={(e) => set({ key: { ...payload.key, sum: e.target.value } })}
            placeholder="human - adult"
          />
        </label>
        <label className="grid gap-1">
          <span style={label}>Key answer</span>
          <input
            style={field}
            value={payload.key.answer}
            onChange={(e) => set({ key: { ...payload.key, answer: e.target.value } })}
            placeholder="baby"
          />
        </label>
      </div>

      <div className="grid gap-2">
        <div className="grid grid-cols-[24px_1.3fr_1fr_1fr_1.6fr_auto] gap-2" style={label}>
          <span />
          <span>Sum</span>
          <span>Answer</span>
          <span>Also accept</span>
          <span>Hint</span>
          <span />
        </div>
        {payload.problems.map((p, i) => (
          <div key={i} className="grid grid-cols-[24px_1.3fr_1fr_1fr_1.6fr_auto] items-center gap-2">
            <span style={{ ...meta, fontWeight: 700 }}>{i + 1}</span>
            <input style={field} value={p.sum} onChange={(e) => setProblem(i, { sum: e.target.value })} placeholder="baby + cow" />
            <input
              style={field}
              value={p.answer}
              onChange={(e) => setProblem(i, { answer: e.target.value })}
              placeholder="calf"
              title={`${lettersOf(p.answer).length} letters`}
            />
            <input
              style={field}
              value={(p.also ?? []).join(", ")}
              onChange={(e) => {
                const also = e.target.value.split(",").map((s) => s.trim());
                setProblem(i, { also: also.some(Boolean) ? also : undefined });
              }}
              placeholder="same length, comma-separated"
            />
            <input style={field} value={p.hint ?? ""} onChange={(e) => setProblem(i, { hint: e.target.value })} placeholder="It'll grow up to say moo." />
            <div className="flex gap-1">
              <button type="button" className="btn btn-outline" style={smallButton} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move sum ${i + 1} up`}>
                ↑
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={smallButton}
                disabled={i === payload.problems.length - 1}
                onClick={() => move(i, 1)}
                aria-label={`Move sum ${i + 1} down`}
              >
                ↓
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={smallButton}
                onClick={() => set({ problems: payload.problems.filter((_, j) => j !== i) })}
                aria-label={`Remove sum ${i + 1}`}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        <div>
          <button
            type="button"
            className="btn btn-outline"
            style={{ height: 40, padding: "0 16px" }}
            disabled={payload.problems.length >= MAX_PROBLEMS}
            onClick={() => set({ problems: [...payload.problems, { sum: "", answer: "", hint: "" }] })}
          >
            Add a sum
          </button>
        </div>
      </div>

      <div className="grid gap-1" style={meta}>
        <div style={{ color: "var(--color-mute)" }}>
          Join words with spaces around + and -: <em>king - man + woman</em>. Answers are letters and spaces, and set the
          reader&apos;s tiles. Order them easiest to hardest, and let the later sums use earlier answers as terms — the last
          should be the hardest. {MIN_PROBLEMS}–{MAX_PROBLEMS} sums; the daily runs have five.
        </div>
        {!parsed.ok && <div style={{ color: "var(--color-true)", fontWeight: 600 }}>{parsed.error}</div>}
      </div>

      {parsed.ok && (
        <div className="grid gap-1.5" style={{ maxWidth: 460, padding: 12, border: "1px dashed var(--hair-28)" }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20 }}>
            From {parsed.puzzle.key.answer} to {parsed.puzzle.problems[parsed.puzzle.problems.length - 1].answer}
          </div>
          <SumLine terms={parsed.puzzle.key.terms} answer={parsed.puzzle.key.answer} state="key" label="Key" />
          {parsed.puzzle.problems.map((p, i) => {
            const earlier = [parsed.puzzle.key.answer, ...parsed.puzzle.problems.slice(0, i).map((q) => q.answer)];
            const uses = buildsOn(p.terms, earlier);
            return (
              <div key={i}>
                <SumLine terms={p.terms} answer={p.answer} state="earned" label={String(i + 1)} />
                {uses.length > 0 && (
                  <div style={{ ...meta, fontSize: 11.5, paddingLeft: 34, color: "var(--color-mute)" }}>
                    builds on {uses.join(", ")}
                  </div>
                )}
              </div>
            );
          })}
          {lastStandsAlone(parsed.puzzle) && (
            <div style={{ ...meta, fontSize: 12 }}>
              The last sum doesn&apos;t build on an earlier answer — the hardest one reads best when it does.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
