"use client";

import { Bee, Hive, S, Tile, Trail } from "../shared/art/parts";
import { HONEY, HONEY_PALE, INK, PAPER, TILE } from "../shared/art/palette";
import DemoPlayer, { Overlay, Pointer, type DemoBeat, type DemoFrame } from "../shared/Demo";

/**
 * Dance's how-to demo: a 3 × 3 grid, the bee in the top-left corner, two
 * flashes. Flash 1 darkens the square to the bee's right, so the only way in
 * is down and then across. Drawn with the board's own parts and colours.
 */

const SIZE = 3;
const HIVE = 4;
const START = 0;
const FLASHES = [
  [1, 2, 5, 7],
  [0, 2, 6, 8],
];
const ROUTE = [3, 4];
const VIEW = `0 0 ${SIZE * S} ${SIZE * S}`;

const BEATS: DemoBeat[] = [
  {
    title: "Watch the dance",
    text: "Each flash darkens the squares the bee can't fly into on that move. One flash per move.",
  },
  {
    title: "Plan from memory",
    text: "Tap squares to draw the route. Step 1 has to dodge flash 1, step 2 flash 2.",
  },
  {
    title: "Fly home",
    text: "The bee flies one square per flash. A dark square stops it; the hive wins it.",
  },
];

interface Frame extends DemoFrame {
  flash: number | null;
  bee: number;
  path: number[];
  /** Squares the route could extend into. */
  pale: number[];
  pointer: { x: number; y: number; hidden?: boolean; tap?: number };
  home?: boolean;
}

const xy = (cell: number) => ({ x: (cell % SIZE) * S + S / 2, y: Math.floor(cell / SIZE) * S + S / 2 });
const away = { ...xy(8), hidden: true };

const FRAMES: Frame[] = [
  { beat: 0, ms: 900, flash: null, bee: START, path: [], pale: [], pointer: away },
  { beat: 0, ms: 1400, flash: 0, bee: START, path: [], pale: [], pointer: away },
  { beat: 0, ms: 320, flash: null, bee: START, path: [], pale: [], pointer: away },
  { beat: 0, ms: 1400, flash: 1, bee: START, path: [], pale: [], pointer: away },
  { beat: 0, ms: 600, flash: null, bee: START, path: [], pale: [], pointer: away },
  { beat: 1, ms: 800, flash: null, bee: START, path: [], pale: [1, 3], pointer: xy(3) },
  { beat: 1, ms: 900, flash: null, bee: START, path: [3], pale: [6], pointer: { ...xy(3), tap: 1 } },
  { beat: 1, ms: 550, flash: null, bee: START, path: [3], pale: [6], pointer: xy(4) },
  { beat: 1, ms: 1500, flash: null, bee: START, path: ROUTE, pale: [], pointer: { ...xy(4), tap: 2 } },
  { beat: 2, ms: 220, flash: 0, bee: START, path: [], pale: [], pointer: away },
  { beat: 2, ms: 620, flash: 0, bee: ROUTE[0], path: [], pale: [], pointer: away },
  { beat: 2, ms: 160, flash: null, bee: ROUTE[0], path: [], pale: [], pointer: away },
  { beat: 2, ms: 220, flash: 1, bee: ROUTE[0], path: [], pale: [], pointer: away },
  { beat: 2, ms: 620, flash: 1, bee: ROUTE[1], path: [], pale: [], pointer: away },
  { beat: 2, ms: 2800, flash: null, bee: ROUTE[1], path: [], pale: [], pointer: away, home: true },
];

export default function DanceHowTo() {
  return (
    <DemoPlayer
      beats={BEATS}
      frames={FRAMES}
      label="Two flashes darken squares; the bee then flies down and across to the hive, dodging them."
      render={(f) => {
        const dark = new Set(f.flash === null ? [] : FLASHES[f.flash]);
        const bee = xy(f.bee);
        return (
          <>
          <svg viewBox={VIEW} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full">
            {Array.from({ length: SIZE * SIZE }, (_, cell) => (
              <Tile
                key={cell}
                x={(cell % SIZE) * S}
                y={Math.floor(cell / SIZE) * S}
                fill={dark.has(cell) ? INK : cell === HIVE ? HONEY : f.pale.includes(cell) ? HONEY_PALE : TILE}
                style={{ transition: "fill 140ms ease" }}
              />
            ))}
            <Hive {...xy(HIVE)} home={f.home} />

            {f.home && <Trail points={[START, ...ROUTE].map(xy)} dashed />}

            {f.path.length > 0 && (
              <g>
                <Trail points={[START, ...f.path].map(xy)} width={7} />
                {f.path.map((cell, i) => {
                  const p = xy(cell);
                  const tip = i === f.path.length - 1;
                  return (
                    <g key={cell}>
                      <circle cx={p.x} cy={p.y} r={17} fill={tip ? PAPER : INK} stroke={INK} strokeWidth={tip ? 5 : 0} />
                      <text
                        x={p.x}
                        y={p.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="var(--font-ui)"
                        fontWeight={700}
                        fontSize={18}
                        fill={tip ? INK : PAPER}
                      >
                        {i + 1}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            <g
              className="demo-pointer"
              style={{ transform: `translate(${bee.x}px, ${bee.y}px)` }}
            >
              <Bee scale={0.95} />
            </g>

            {f.flash !== null && (
              <text
                x={SIZE * S - 10}
                y={14}
                textAnchor="end"
                dominantBaseline="hanging"
                fontFamily="var(--font-ui)"
                fontWeight={700}
                fontSize={20}
                fill={PAPER}
              >
                {f.flash + 1}
              </text>
            )}
          </svg>
          <Overlay viewBox={VIEW}>
            <Pointer {...f.pointer} />
          </Overlay>
          </>
        );
      }}
    />
  );
}
