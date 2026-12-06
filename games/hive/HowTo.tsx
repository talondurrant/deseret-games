"use client";

import { S, WALL } from "../shared/art/parts";
import DemoPlayer, { Overlay, Pointer, type DemoBeat, type DemoFrame } from "../shared/Demo";
import HiveGrid from "./HiveGrid";
import { cascadeFor, edgeLocation, geometry, isFilled } from "./engine";

/**
 * Hive's how-to demo: a 3 × 3 comb with par 2, solved in two taps.
 *
 * Edges are numbered as the engine numbers them: horizontal walls first, row
 * by row (0–5), then vertical (6–11). The centre's top and bottom walls start
 * closed, so the first tap (left of the centre) leaves the centre one side
 * short and the bees close it; the second tap, on the outer ring, sets off a
 * chain all the way round. The cascades come from the real engine.
 */

const W = 3;
const H = 3;
const geo = geometry(W, H);
const START = [1, 4];
const TAPS = [8, 6];

/** Margin HiveGrid draws its grid inside. */
const P = WALL / 2 + 2;
const VIEW = `0 0 ${W * S + 2 * P} ${H * S + 2 * P}`;

const BEATS: DemoBeat[] = [
  { title: "Close a wall", text: "Tap a gap between two cells to close it. Each tap is one move." },
  {
    title: "The bees help",
    text: "A cell with three sides closed closes the fourth itself, and fills with honey.",
  },
  { title: "Set off a chain", text: "One tap can seal cell after cell. Fill the whole comb to finish." },
  { title: "Beat par", text: "Par is the fewest taps that can do it. This comb takes just two." },
];

interface Frame extends DemoFrame {
  closed: number[];
  /** What just changed, to animate in. */
  fresh: { edges: number[]; cells: number[] };
  pointer: { x: number; y: number; hidden?: boolean; tap?: number };
}

function wallCentre(e: number) {
  const at = edgeLocation(geo, e);
  return at.kind === "h"
    ? { x: P + (at.c + 0.5) * S, y: P + (at.r + 1) * S }
    : { x: P + (at.c + 1) * S, y: P + (at.r + 0.5) * S };
}

function script(): Frame[] {
  const closed = Array.from({ length: geo.edgeCount }, (_, e) => (START.includes(e) ? 1 : 0));
  const none = { edges: [], cells: [] };
  const frames: Frame[] = [
    { beat: 0, ms: 900, closed: [...closed], fresh: none, pointer: { ...wallCentre(TAPS[0]), hidden: true } },
  ];

  TAPS.forEach((tap, k) => {
    const at = wallCentre(tap);
    // Come to rest over the wall before tapping it.
    frames.push({ beat: k === 0 ? 0 : 2, ms: 650, closed: [...closed], fresh: none, pointer: at });
    cascadeFor(geo, closed, tap).forEach((step, i) => {
      for (const e of step.edges) closed[e] = 1;
      frames.push({
        // The first tap's own wall is beat 0; what the bees do after it is beat 1.
        beat: k === 0 ? (i === 0 ? 0 : 1) : 2,
        ms: k === 0 && i === 0 ? 1100 : i === 0 ? 420 : 340,
        closed: [...closed],
        fresh: step,
        pointer: { ...at, tap: k },
      });
    });
    // Let the result sink in.
    frames[frames.length - 1].ms = k === 0 ? 2400 : 900;
  });

  frames.push({ beat: 3, ms: 3200, closed: [...closed], fresh: none, pointer: { ...wallCentre(TAPS[1]), hidden: true } });
  return frames;
}

const FRAMES = script();

export default function HiveHowTo() {
  return (
    <DemoPlayer
      beats={BEATS}
      frames={FRAMES}
      label="A small comb: tapping two walls closes the rest and fills every cell with honey."
      render={(f, i) => (
        <>
          <HiveGrid
            width={W}
            height={H}
            label="Example comb"
            wallTone={(e) => (f.closed[e] ? "closed" : "open")}
            cellTone={(cell) => (isFilled(geo, f.closed, cell) ? "honey" : "empty")}
            interactive={() => false}
            onWall={() => {}}
            wallLabel={() => ""}
            anim={{
              id: i,
              edges: new Map(f.fresh.edges.map((e) => [e, 0])),
              cells: new Map(f.fresh.cells.map((c) => [c, 0])),
            }}
          />
          <Overlay viewBox={VIEW}>
            <Pointer {...f.pointer} />
          </Overlay>
        </>
      )}
    />
  );
}
