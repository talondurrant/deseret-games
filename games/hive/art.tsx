import { Bee, Comb, GAP, hexPoints, RADIUS, S, STROKE, Trail, WALL } from "../shared/art/parts";
import { at, COVER, Field, key, MarkTile, type ArtProps } from "../shared/art/scene";

/**
 * Hive's cover and mark, drawn with the board's own parts: two sealed corners
 * of the comb, a few walls going up between them, and a bee crossing over.
 */

// Grid-line wall segments: [x1, y1, x2, y2] in cells.
const WALLS: Array<[number, number, number, number]> = [
  // Sealed 2 × 2, top left
  [1, 0, 1, 2],
  [2, 0, 2, 2],
  [0, 1, 2, 1],
  [0, 2, 2, 2],
  // Sealed 2 × 2, bottom right
  [5, 1, 5, 3],
  [6, 1, 6, 3],
  [5, 1, 7, 1],
  [5, 2, 7, 2],
  // Walls going up in the middle
  [3, 0, 3, 1],
  [3, 2, 4, 2],
  [4, 1, 4, 2],
  [2, 2, 2, 3],
];

const HONEY_CELLS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [5, 1],
  [6, 1],
  [5, 2],
  [6, 2],
];

export function HiveCover({ tone }: ArtProps) {
  const fills = Object.fromEntries(HONEY_CELLS.map(([c, r]) => [key(c, r), tone.honey]));
  return (
    <g>
      <Field tone={tone} fills={fills} />
      {HONEY_CELLS.map(([c, r]) => (
        <Comb key={key(c, r)} {...at(c, r)} color={tone.comb} />
      ))}
      <g stroke={tone.line} strokeWidth={WALL} strokeLinecap="square">
        {WALLS.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1 * S} y1={y1 * S} x2={x2 * S} y2={y2 * S} />
        ))}
      </g>
      <rect
        x={0}
        y={0}
        width={COVER.w}
        height={COVER.h}
        rx={RADIUS + GAP / 2}
        fill="none"
        stroke={tone.line}
        strokeWidth={WALL}
      />
      <Trail points={[at(2, 0.6), at(2.9, 0.9), at(3.5, 1.4)]} dashed tone={tone} />
      <Bee {...at(3.85, 1.25)} scale={1.25} rotate={12} tone={tone} />
    </g>
  );
}

export function HiveMark({ tone }: ArtProps) {
  // Three cells of comb, one still filling.
  const r = 19;
  const dx = r * Math.sqrt(3);
  const cells = [
    { x: 50 - dx / 2, y: 38, fill: tone.honey },
    { x: 50 + dx / 2, y: 38, fill: tone.honey },
    { x: 50, y: 38 + r * 1.5, fill: tone.honeyPale },
  ];
  return (
    <g>
      <MarkTile tone={tone} />
      {cells.map((c, i) => (
        <polygon
          key={i}
          points={hexPoints(c.x, c.y, r)}
          fill={c.fill}
          stroke={tone.line}
          strokeWidth={STROKE}
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}
