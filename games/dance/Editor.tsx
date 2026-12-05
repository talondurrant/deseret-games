"use client";

import { useMemo, useState } from "react";
import { rngFrom } from "../shared/random";
import type { EditorProps } from "../types";
import {
  MAX_FLASHES,
  MAX_SIZE,
  MIN_SIZE,
  centreOf,
  generateDance,
  readPayload,
  solveDance,
  type DancePayload,
} from "./engine";

/**
 * Authoring a dance: pick a size and a start, then paint each flash's blocked
 * squares. Par is solved live. The payload stays the readable JSON documented
 * in `engine.ts`.
 */

const emptyFlash = (size: number) => Array.from({ length: size }, () => ".".repeat(size));

/** Best-effort read of whatever's in the payload, so a half-broken one still opens. */
function normalise(value: unknown): DancePayload {
  const v = (value ?? {}) as Partial<DancePayload>;
  let size = typeof v.size === "number" && Number.isInteger(v.size) ? v.size : 7;
  size = Math.min(MAX_SIZE, Math.max(MIN_SIZE, size % 2 ? size : size + 1));
  const start: [number, number] =
    Array.isArray(v.start) && v.start.length === 2
      ? [clamp(Number(v.start[0]) || 0, size), clamp(Number(v.start[1]) || 0, size)]
      : [0, 0];
  const flashes = (Array.isArray(v.flashes) && v.flashes.length ? v.flashes : [emptyFlash(size)])
    .slice(0, MAX_FLASHES)
    .map((f) =>
      Array.from({ length: size }, (_, r) => {
        const row = Array.isArray(f) && typeof f[r] === "string" ? f[r] : "";
        return Array.from({ length: size }, (_, c) => (row[c] === "x" || row[c] === "X" ? "x" : ".")).join("");
      }),
    );
  return { size, start, flashes };
}

const clamp = (n: number, size: number) => Math.min(size - 1, Math.max(0, Math.round(n)));

/** Re-centre a payload on a new size, keeping the shapes around the hive. */
function resize(p: DancePayload, size: number): DancePayload {
  const off = (size - p.size) / 2;
  const move = (n: number) => n + off;
  const flashes = p.flashes.map((f) => {
    const rows = Array.from({ length: size }, () => Array<string>(size).fill("."));
    f.forEach((row, r) =>
      [...row].forEach((ch, c) => {
        const nr = move(r);
        const nc = move(c);
        if (ch === "x" && nr >= 0 && nr < size && nc >= 0 && nc < size) rows[nr][nc] = "x";
      }),
    );
    const m = (size - 1) / 2;
    rows[m][m] = ".";
    return rows.map((r) => r.join(""));
  });
  let start: [number, number] = [clamp(move(p.start[0]), size), clamp(move(p.start[1]), size)];
  if (start[0] === (size - 1) / 2 && start[1] === (size - 1) / 2) start = [0, 0];
  return { size, start, flashes };
}

const label = {
  fontFamily: "var(--font-ui)",
  fontWeight: 600,
  fontSize: 10.5,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  color: "var(--color-ink-2)",
};

const input = {
  height: 36,
  padding: "0 8px",
  border: "1px solid var(--hair-22)",
  borderRadius: 4,
  fontFamily: "var(--font-ui)",
  fontSize: 14,
  width: 72,
};

export default function DanceEditor({ value, onChange }: EditorProps) {
  const payload = useMemo(() => normalise(value), [value]);
  const { size, start, flashes } = payload;
  const centre = centreOf(size);

  const [selected, setSelected] = useState(0);
  const [tool, setTool] = useState<"paint" | "start">("paint");
  const [gen, setGen] = useState({ size: 7, flashes: 3, density: 22 });
  const current = Math.min(selected, flashes.length - 1);

  const analysis = useMemo(() => {
    try {
      const { par } = solveDance(readPayload(payload));
      return par === null ? { error: "Unsolvable" } : { par };
    } catch (err) {
      return { error: (err as Error).message };
    }
  }, [payload]);

  const commit = (next: DancePayload) => onChange(next);

  const clickCell = (r: number, c: number) => {
    const cell = r * size + c;
    if (cell === centre) return;
    if (tool === "start") {
      commit({ ...payload, start: [r, c] });
      return;
    }
    const rows = [...flashes[current]];
    const row = [...rows[r]];
    row[c] = row[c] === "x" ? "." : "x";
    rows[r] = row.join("");
    commit({ ...payload, flashes: flashes.map((f, i) => (i === current ? rows : f)) });
  };

  const addFlash = () => {
    if (flashes.length >= MAX_FLASHES) return;
    commit({ ...payload, flashes: [...flashes, emptyFlash(size)] });
    setSelected(flashes.length);
  };
  const removeFlash = () => {
    if (flashes.length <= 1) return;
    commit({ ...payload, flashes: flashes.filter((_, i) => i !== current) });
    setSelected(Math.max(0, current - 1));
  };
  const clearFlash = () =>
    commit({ ...payload, flashes: flashes.map((f, i) => (i === current ? emptyFlash(size) : f)) });

  const generate = () => {
    const s = gen.size % 2 ? gen.size : gen.size + 1;
    const next = generateDance(rngFrom(Math.floor(Math.random() * 2 ** 32)), {
      size: Math.min(MAX_SIZE, Math.max(MIN_SIZE, s)),
      flashes: Math.min(MAX_FLASHES, Math.max(1, gen.flashes)),
      density: gen.density / 100,
    });
    setSelected(0);
    commit(next);
  };

  const others = new Set<number>();
  flashes.forEach((f, i) => {
    if (i === current) return;
    f.forEach((row, r) => [...row].forEach((ch, c) => ch === "x" && others.add(r * size + c)));
  });

  const cellPx = Math.floor(380 / size);

  return (
    <div className="flex flex-col gap-5" style={{ fontFamily: "var(--font-ui)", fontSize: 14 }}>
      {/* Generate */}
      <fieldset className="flex flex-wrap items-end gap-3 p-3" style={{ border: "1px solid var(--hair)", borderRadius: 4 }}>
        <legend style={{ ...label, padding: "0 4px" }}>Generate</legend>
        <NumberField label="Size" value={gen.size} min={MIN_SIZE} max={MAX_SIZE} step={2} onChange={(n) => setGen({ ...gen, size: n })} />
        <NumberField label="Flashes" value={gen.flashes} min={1} max={MAX_FLASHES} onChange={(n) => setGen({ ...gen, flashes: n })} />
        <NumberField label="Density %" value={gen.density} min={5} max={50} step={1} onChange={(n) => setGen({ ...gen, density: n })} />
        <button type="button" onClick={generate} className="btn btn-outline" style={{ height: 36, padding: "0 16px" }}>
          Generate
        </button>
        <span style={{ fontSize: 12, color: "var(--color-mute)" }}>Replaces the dance below.</span>
      </fieldset>

      {/* Size, par */}
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          <span style={label}>Grid size</span>
          <select
            value={size}
            onChange={(e) => commit(resize(payload, Number(e.target.value)))}
            style={{ ...input, width: 96 }}
          >
            {[5, 7, 9, 11].map((n) => (
              <option key={n} value={n}>
                {n}×{n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1">
          <span style={label}>Tool</span>
          <div className="flex gap-1.5">
            {(["paint", "start"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTool(t)}
                className={`btn ${tool === t ? "btn-primary" : "btn-outline"}`}
                style={{ height: 36, padding: "0 12px" }}
              >
                {t === "paint" ? "Paint blocks" : "Place bee"}
              </button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex flex-col items-end gap-1">
          <span style={label}>Par</span>
          <span
            role="status"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "error" in analysis ? 14 : 28,
              lineHeight: 1,
              color: "error" in analysis ? "var(--color-true)" : "var(--color-ink)",
              maxWidth: 260,
              textAlign: "right",
            }}
          >
            {"error" in analysis ? analysis.error : analysis.par}
          </span>
        </div>
      </div>

      {/* Flashes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span style={{ ...label, marginRight: 4 }}>Flashes</span>
        {flashes.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSelected(i)}
            className={`btn ${i === current ? "btn-primary" : "btn-outline"}`}
            style={{ height: 32, minWidth: 32, padding: "0 10px" }}
            aria-pressed={i === current}
          >
            {i + 1}
          </button>
        ))}
        <button
          type="button"
          onClick={addFlash}
          disabled={flashes.length >= MAX_FLASHES}
          className="btn btn-outline"
          style={{ height: 32, padding: "0 10px" }}
        >
          + Add
        </button>
        <span className="ml-auto flex gap-3">
          <button type="button" onClick={clearFlash} className="link-meta">
            Clear flash {current + 1}
          </button>
          <button
            type="button"
            onClick={removeFlash}
            disabled={flashes.length <= 1}
            className="link-meta"
            style={{ opacity: flashes.length <= 1 ? 0.4 : 1 }}
          >
            Remove flash {current + 1}
          </button>
        </span>
      </div>

      {/* Grid */}
      <div>
        <div
          role="grid"
          aria-label={`Flash ${current + 1}`}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${size}, ${cellPx}px)`,
            gap: 3,
            width: "max-content",
          }}
        >
          {flashes[current].map((row, r) =>
            [...row].map((ch, c) => {
              const cell = r * size + c;
              const isCentre = cell === centre;
              const isStart = r === start[0] && c === start[1];
              const blocked = ch === "x";
              return (
                <button
                  key={cell}
                  type="button"
                  onClick={() => clickCell(r, c)}
                  aria-label={`Row ${r + 1}, column ${c + 1}${isCentre ? ", hive" : ""}${
                    isStart ? ", bee start" : ""
                  }${blocked ? ", blocked" : ""}`}
                  style={{
                    width: cellPx,
                    height: cellPx,
                    borderRadius: 6,
                    border: others.has(cell) && !blocked ? "2px dashed var(--hair-28)" : "none",
                    background: isCentre
                      ? "var(--color-accent)"
                      : blocked
                        ? "var(--color-ink)"
                        : "var(--color-tint)",
                    color: blocked ? "var(--color-accent)" : "var(--color-ink)",
                    fontSize: cellPx * 0.42,
                    lineHeight: 1,
                    cursor: isCentre ? "default" : "pointer",
                  }}
                >
                  {isCentre ? "⬡" : isStart ? "🐝" : ""}
                </button>
              );
            }),
          )}
        </div>
        <p className="mt-2" style={{ fontSize: 12, color: "var(--color-mute)" }}>
          {tool === "paint"
            ? `Click to block or open a square on flash ${current + 1} (used on move ${current + 1}${
                flashes.length > 1 ? `, ${current + 1 + flashes.length}, …` : " and every move after"
              }). Dashed squares are blocked on another flash.`
            : "Click a square to start the bee there. The hive stays in the centre."}
        </p>
      </div>
    </div>
  );
}

function NumberField({
  label: text,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange(n: number): void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span style={label}>{text}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))));
        }}
        style={input}
      />
    </label>
  );
}
