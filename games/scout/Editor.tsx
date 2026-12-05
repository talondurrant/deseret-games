"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { rngFrom } from "../shared/random";
import type { EditorProps } from "../types";
import {
  MAX_SIZE,
  MIN_SIZE,
  canClose,
  checkFlowers,
  checkScout,
  dragTrail,
  generateScout,
  isFlowerCode,
  pathError,
  readPayload,
  searchLoops,
  stepTrail,
  toPayload,
  type ScoutLayout,
  type Trail,
} from "./engine";
import Meadow from "./Meadow";

type Tool = "solution" | "." | "H" | "#" | "0" | "1" | "2" | "3" | "4";

const TOOLS: Array<{ tool: Tool; label: string }> = [
  { tool: "solution", label: "Draw loop" },
  { tool: "H", label: "Hive" },
  { tool: "0", label: "Bud 0" },
  { tool: "1", label: "Flower 1" },
  { tool: "2", label: "Flower 2" },
  { tool: "3", label: "Flower 3" },
  { tool: "4", label: "Flower 4" },
  { tool: "#", label: "Obstacle" },
  { tool: ".", label: "Erase" },
];

const label: CSSProperties = {
  fontFamily: "var(--font-ui)",
  fontWeight: 600,
  fontSize: 10.5,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--color-ink-2)",
};

const meta: CSSProperties = { fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-ink-2)" };

/**
 * Scout's authoring view: paint the meadow, draw the solution loop, and watch
 * the checks update. Every edit goes out through `onChange` as the payload
 * documented in `engine.ts`. Drags are drafted locally and committed on
 * release, so one stroke is one change.
 */
export default function ScoutEditor({ value, onChange }: EditorProps) {
  const saved = useMemo(() => readPayload(value), [value]);
  const [tool, setTool] = useState<Tool>("solution");
  const [draft, setDraftState] = useState<{ layout: ScoutLayout; solution: number[] } | null>(null);
  const draftRef = useRef(draft);
  const setDraft = (next: typeof draft) => {
    draftRef.current = next;
    setDraftState(next);
  };
  const [uniqueness, setUniqueness] = useState<{ key: string; text: string } | null>(null);

  const { layout, solution } = draft ?? saved;
  const emit = (next: { layout: ScoutLayout; solution: readonly number[] }) =>
    onChange(toPayload(next.layout, next.solution));

  const check = checkScout(layout, solution);
  const closed = pathError(layout, solution) === null && canClose(layout, solution);
  const flowerCount = [...layout.cells].filter(isFlowerCode).length;
  const stateKey = layout.cells + solution.join(",");

  // --- Painting and drawing -------------------------------------------------

  const paint = (base: { layout: ScoutLayout; solution: number[] }, cell: number, tap: boolean) => {
    const cells = [...base.layout.cells];
    let next: Tool = tool;
    if (tool === "solution") return base;
    // Tapping a cell with what it already holds clears it.
    if (tap && cells[cell] === tool) next = ".";
    if (cells[cell] === next) return base;
    let path = base.solution;
    if (next === "H") {
      const old = cells.indexOf("H");
      if (old >= 0) cells[old] = ".";
      path = [];
    } else if (cells[cell] === "H") {
      path = [];
    }
    cells[cell] = next;
    return { layout: { ...base.layout, cells: cells.join("") }, solution: path };
  };

  const trailOf = (s: { layout: ScoutLayout; solution: number[] }): Trail => ({ path: s.solution, closed: false });

  const onCellDown = (cell: number) => {
    const base = { layout, solution };
    if (tool === "solution") {
      // The saved loop is closed implicitly; editing always works on the open
      // path, so the author can keep drawing after touching the hive.
      const step = stepTrail(layout, trailOf(base), cell, "tap");
      setDraft(step ? { layout, solution: step.path } : base);
    } else {
      setDraft(paint(base, cell, true));
    }
  };
  const onCellEnter = (cell: number) => {
    const current = draftRef.current;
    if (!current) return;
    if (tool === "solution") {
      const step = dragTrail(current.layout, trailOf(current), cell);
      if (step) setDraft({ ...current, solution: step.path });
    } else {
      setDraft(paint(current, cell, false));
    }
  };
  const onRelease = () => {
    const current = draftRef.current;
    setDraft(null);
    if (current) emit(current);
  };

  // --- Whole-grid actions ---------------------------------------------------

  const resize = (width: number, height: number) => {
    if (!Number.isInteger(width) || !Number.isInteger(height)) return;
    width = Math.min(MAX_SIZE, Math.max(MIN_SIZE, width));
    height = Math.min(MAX_SIZE, Math.max(MIN_SIZE, height));
    let cells = "";
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        cells += r < layout.height && c < layout.width ? layout.cells[r * layout.width + c] : ".";
      }
    }
    const kept: number[] = [];
    for (const cell of solution) {
      const r = Math.floor(cell / layout.width);
      const c = cell % layout.width;
      if (r >= height || c >= width) break;
      kept.push(r * width + c);
    }
    emit({ layout: { width, height, cells }, solution: kept });
  };

  const generate = () => {
    const seed = `scout:admin:${Date.now()}:${Math.random()}`;
    onChange(generateScout(rngFrom(seed), { width: layout.width, height: layout.height }));
  };

  const autoNumber = () => {
    const touches = new Map(checkFlowers(layout, solution).map((f) => [f.cell, f.touches]));
    const cells = [...layout.cells].map((ch, i) => (isFlowerCode(ch) ? String(touches.get(i) ?? 0) : ch));
    emit({ layout: { ...layout, cells: cells.join("") }, solution });
  };

  const checkUnique = () => {
    const sets = new Set<string>();
    const result = searchLoops(layout, 1_000_000, (path) => {
      sets.add([...path].sort((a, b) => a - b).join(","));
      return sets.size >= 2;
    });
    const text =
      sets.size >= 2
        ? "More than one loop works. Add a flower where the loops differ to pin it down."
        : sets.size === 1
          ? result.exhausted
            ? "Gave up searching before proving there's only one loop."
            : "Only one loop works."
          : result.exhausted
            ? "Gave up searching before finding a loop."
            : "No loop satisfies these flowers.";
    setUniqueness({ key: stateKey, text });
  };

  const offCells = new Set(check.offFlowers.map((f) => f.cell));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <SizeField label="Width" value={layout.width} onChange={(w) => resize(w, layout.height)} />
        <SizeField label="Height" value={layout.height} onChange={(h) => resize(layout.width, h)} />
        <button type="button" onClick={generate} className="btn btn-outline" style={{ height: 42, padding: "0 16px" }}>
          Generate
        </button>
      </div>

      <div>
        <div style={label} className="pb-1.5">
          Tool
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tool">
          {TOOLS.map((t) => (
            <button
              key={t.tool}
              type="button"
              role="radio"
              aria-checked={tool === t.tool}
              onClick={() => setTool(t.tool)}
              className={`btn ${tool === t.tool ? "btn-primary" : "btn-outline"}`}
              style={{ height: 34, padding: "0 12px", fontSize: 13 }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p style={{ ...meta, marginTop: 6, fontSize: 12 }}>
          {tool === "solution"
            ? "Drag from the hive to draw the loop; drag back to retrace, tap the loop to cut it."
            : "Tap or drag to paint. Tapping a cell with the same thing clears it. Moving the hive clears the loop."}
        </p>
      </div>

      <div
        style={{
          width: "100%",
          maxWidth: 520,
          aspectRatio: `${layout.width} / ${layout.height}`,
          border: "1px dashed var(--hair-28)",
          padding: 8,
        }}
      >
        <Meadow
          layout={layout}
          path={solution}
          closed={closed}
          label="Puzzle grid"
          onCellDown={onCellDown}
          onCellEnter={onCellEnter}
          onRelease={onRelease}
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={autoNumber}
          disabled={flowerCount === 0 || solution.length === 0}
          className="btn btn-outline"
          style={{ height: 40, padding: "0 16px" }}
        >
          Auto-number flowers from loop
        </button>
        <button
          type="button"
          onClick={() => emit({ layout, solution: [] })}
          disabled={solution.length === 0}
          className="btn btn-outline"
          style={{ height: 40, padding: "0 16px" }}
        >
          Clear loop
        </button>
        <button
          type="button"
          onClick={checkUnique}
          disabled={check.errors.length > 0}
          className="btn btn-outline"
          style={{ height: 40, padding: "0 16px" }}
        >
          Check uniqueness
        </button>
      </div>

      <div role="status" aria-live="polite">
        <div style={label} className="pb-1.5">
          Checks
        </div>
        {check.errors.length === 0 ? (
          <p style={{ ...meta, color: "var(--color-ink)" }}>
            Ready: the loop is {solution.length} cells and satisfies all {flowerCount}{" "}
            {flowerCount === 1 ? "flower" : "flowers"}.
          </p>
        ) : (
          <ul style={{ ...meta, color: "var(--color-true)", listStyle: "disc", paddingLeft: 18 }}>
            {check.errors.slice(0, 8).map((err) => (
              <li key={err}>{err}</li>
            ))}
            {check.errors.length > 8 && <li>…and {check.errors.length - 8} more</li>}
          </ul>
        )}
        {!check.loopOk && offCells.size > 0 && solution.length > 0 && (
          <p style={{ ...meta, marginTop: 4, fontSize: 12 }}>
            {offCells.size} {offCells.size === 1 ? "flower doesn't" : "flowers don't"} match the loop yet.
          </p>
        )}
        {uniqueness?.key === stateKey && <p style={{ ...meta, marginTop: 6 }}>{uniqueness.text}</p>}
      </div>
    </div>
  );
}

function SizeField({ label: text, value, onChange }: { label: string; value: number; onChange(n: number): void }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span style={label}>{text}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input"
        style={{ width: 84, borderRadius: 4 }}
      >
        {Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}
