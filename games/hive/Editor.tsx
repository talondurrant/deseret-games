"use client";

import { useMemo } from "react";
import { rngFrom } from "../shared/random";
import type { EditorProps } from "../types";
import HiveGrid from "./HiveGrid";
import {
  MAX_SIZE,
  MIN_SIZE,
  analyse,
  edgeLocation,
  generateHive,
  geometry,
  parseHivePuzzle,
  payloadFromWalls,
  validatePayload,
  wallsFromPayload,
  type HivePayload,
} from "./engine";

const label = {
  fontFamily: "var(--font-ui)",
  fontWeight: 600,
  fontSize: 10.5,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  color: "var(--color-ink-2)",
};

const meta = { fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-ink-2)" };

const fresh = (width: number, height: number) =>
  generateHive(rngFrom(Math.floor(Math.random() * 2 ** 32)), { width, height });

/**
 * Admin authoring for Hive. Click a wall to toggle it between closed and open.
 * Black walls are authored; grey walls close by themselves when the puzzle
 * settles; amber dashes are traps (walls on no loop) at the start.
 */
export default function HiveEditor({ value, onChange }: EditorProps) {
  const checked = useMemo(() => {
    try {
      return { ok: true as const, payload: validatePayload(value) };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [value]);

  if (!checked.ok) {
    return (
      <div className="grid gap-3">
        <p style={{ ...meta, color: "var(--color-true)" }}>{checked.error}</p>
        <div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ height: 44, padding: "0 20px" }}
            onClick={() => onChange(fresh(6, 6))}
          >
            Start from a generated 6×6
          </button>
        </div>
      </div>
    );
  }

  return <Authoring payload={checked.payload} onChange={onChange} />;
}

function Authoring({ payload, onChange }: { payload: HivePayload; onChange(v: unknown): void }) {
  const { width, height } = payload;
  const walls = wallsFromPayload(payload);
  const geo = geometry(width, height);

  const facts = useMemo(() => analyse(width, height, walls), [width, height, walls]);
  const problem = useMemo(() => {
    try {
      parseHivePuzzle(payload, { gameId: "hive", date: "2026-01-01", edition: 1 });
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  }, [payload]);
  const traps = new Set(facts.bridges);

  const toggle = (e: number) => {
    const next = Array.from(walls);
    next[e] = next[e] === "1" ? "0" : "1";
    onChange(payloadFromWalls(width, height, next));
  };

  /** Resize, keeping the walls that still fit; new walls start open. */
  const resize = (w: number, h: number) => {
    const nw = Math.min(MAX_SIZE, Math.max(MIN_SIZE, w));
    const nh = Math.min(MAX_SIZE, Math.max(MIN_SIZE, h));
    const next = {
      width: nw,
      height: nh,
      h: Array.from({ length: nh - 1 }, (_, r) =>
        Array.from({ length: nw }, (_, c) => payload.h[r]?.[c] ?? "0").join(""),
      ),
      v: Array.from({ length: nh }, (_, r) =>
        Array.from({ length: nw - 1 }, (_, c) => payload.v[r]?.[c] ?? "0").join(""),
      ),
    };
    onChange(next);
  };

  const wallLabel = (e: number) => {
    const at = edgeLocation(geo, e);
    const state = walls[e] === "1" ? "closed" : "open";
    return `Wall ${at.kind === "h" ? "below" : "right of"} row ${at.r + 1}, column ${at.c + 1}: ${state}. Toggle.`;
  };

  const sizeInput = (name: string, value: number, set: (n: number) => void) => (
    <label className="grid gap-1">
      <span style={label}>{name}</span>
      <select
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        style={{
          width: 80,
          height: 44,
          padding: "0 10px",
          border: "1px solid var(--hair-22)",
          borderRadius: 4,
          background: "var(--color-paper)",
          fontFamily: "var(--font-ui)",
          fontSize: 15,
        }}
      >
        {Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        {sizeInput("Width", width, (n) => resize(n, height))}
        {sizeInput("Height", height, (n) => resize(width, n))}
        <button
          type="button"
          className="btn btn-primary"
          style={{ height: 44, padding: "0 20px" }}
          onClick={() => onChange(fresh(width, height))}
        >
          Generate
        </button>
        <button
          type="button"
          className="btn btn-outline"
          style={{ height: 44, padding: "0 20px" }}
          onClick={() => onChange(payloadFromWalls(width, height, "0".repeat(geo.edgeCount)))}
        >
          Open all walls
        </button>
      </div>

      <div
        style={{
          width: "100%",
          maxWidth: 460,
          aspectRatio: `${width * 100 + 16} / ${height * 100 + 16}`,
          border: "1px dashed var(--hair-28)",
          padding: 10,
          boxSizing: "content-box",
        }}
      >
        <HiveGrid
          width={width}
          height={height}
          label={`Hive editor, ${width} by ${height}`}
          wallTone={(e) =>
            walls[e] === "1" ? "closed" : facts.settled[e] ? "auto" : traps.has(e) ? "trap" : "open"
          }
          cellTone={(cell) => (geo.sides[cell].every((e) => facts.settled[e]) ? "pale" : "empty")}
          interactive={() => true}
          onWall={toggle}
          wallLabel={wallLabel}
        />
      </div>

      <div className="grid gap-1" style={meta}>
        <div>
          <strong style={{ color: "var(--color-true)" }}>Par {facts.par}</strong>
          {" · "}
          {facts.authoredClosed} of {geo.edgeCount} walls closed
          {" · "}settles to {facts.prefilled} pre-filled {facts.prefilled === 1 ? "cell" : "cells"}
          {" · "}
          {traps.size} trap {traps.size === 1 ? "wall" : "walls"} at the start
        </div>
        <div style={{ color: "var(--color-mute)" }}>
          Click a wall to toggle it. Black is closed; grey closes by itself at the start; amber dashes
          sit on no loop, so a click there is wasted.
        </div>
        {problem && <div style={{ color: "var(--color-true)", fontWeight: 600 }}>{problem}</div>}
      </div>
    </div>
  );
}
