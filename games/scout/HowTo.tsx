"use client";

import { S } from "../shared/art/parts";
import DemoPlayer, { Overlay, Pointer, type DemoBeat, type DemoFrame } from "../shared/Demo";
import Meadow from "./Meadow";
import type { ScoutLayout } from "./engine";

/**
 * Scout's how-to demo: a 4 × 3 meadow with the hive in a corner, one
 * three-petal flower and a rock beside it. The loop runs round the edge, which
 * passes the flower on exactly its three open sides. Drawn with the board's
 * own Meadow, so petals fill and counts tick down just as they do in play.
 */

const LAYOUT: ScoutLayout = { width: 4, height: 3, cells: "H..." + ".3#." + "...." };

const LOOP = [0, 1, 2, 3, 7, 11, 10, 9, 8, 4];
/** Meadow's margin around the grid. */
const PAD = 4;
const VIEW = `0 0 ${LAYOUT.width * S + 2 * PAD} ${LAYOUT.height * S + 2 * PAD}`;

const BEATS: DemoBeat[] = [
  { title: "Start at the hive", text: "Touch the hive to set out. The trail leaves from there." },
  {
    title: "Draw a trail",
    text: "Drag through the meadow one square at a time. Rocks and flowers can't be crossed.",
  },
  {
    title: "Mind the flowers",
    text: "A flower with three petals wants the trail beside it on exactly three sides.",
  },
  { title: "Close the loop", text: "Bring the trail back into the hive with every flower satisfied." },
];

interface Frame extends DemoFrame {
  path: number[];
  closed: boolean;
  pointer: { x: number; y: number; hidden?: boolean; tap?: number; press?: boolean };
}

const xy = (cell: number) => ({
  x: PAD + (cell % LAYOUT.width) * S + S / 2,
  y: PAD + Math.floor(cell / LAYOUT.width) * S + S / 2,
});

function script(): Frame[] {
  const frames: Frame[] = [
    { beat: 0, ms: 700, path: [], closed: false, pointer: { ...xy(0), hidden: true } },
    { beat: 0, ms: 600, path: [], closed: false, pointer: xy(0) },
    { beat: 0, ms: 1100, path: [0], closed: false, pointer: { ...xy(0), tap: 0, press: true } },
  ];
  // Cells 1–10 of the loop; the flower's last side comes at index 9 (cell 4).
  for (let i = 1; i < LOOP.length; i++) {
    frames.push({
      beat: i <= 6 ? 1 : 2,
      ms: i === 6 ? 1400 : i === LOOP.length - 1 ? 1500 : 430,
      path: LOOP.slice(0, i + 1),
      closed: false,
      pointer: { ...xy(LOOP[i]), press: true },
    });
  }
  frames.push({ beat: 3, ms: 2900, path: LOOP, closed: true, pointer: { ...xy(0), press: true } });
  frames.push({ beat: 3, ms: 400, path: LOOP, closed: true, pointer: { ...xy(0), hidden: true } });
  return frames;
}

const FRAMES = script();

export default function ScoutHowTo() {
  return (
    <DemoPlayer
      beats={BEATS}
      frames={FRAMES}
      label="A trail leaves the hive, runs round the meadow past a three-petal flower, and closes back at the hive."
      render={(f) => (
        <>
          <Meadow
            layout={LAYOUT}
            path={f.path}
            closed={f.closed}
            celebrate={f.closed}
            disabled
            label="Example meadow"
          />
          <Overlay viewBox={VIEW}>
            <Pointer {...f.pointer} />
          </Overlay>
        </>
      )}
    />
  );
}
