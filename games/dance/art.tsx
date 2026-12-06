import { Bee, Hive, S, Trail } from "../shared/art/parts";
import { at, Field, key, MarkTile, type ArtProps } from "../shared/art/scene";

/**
 * Dance's cover and mark: the flash squares closed in ink, the bee waggling
 * along its planned path to the hive in the middle of the board.
 */

const FLASHED = [
  [1, 0],
  [3, 0],
  [6, 0],
  [2, 2],
  [4, 2],
];
const HIVE: [number, number] = [5, 1];

/** A waggle run: a dotted zig-zag from (x1, y) to (x2, y). */
function waggle(x1: number, x2: number, y: number, amp = 14, step = 22) {
  let d = `M${x1} ${y}`;
  for (let x = x1, up = true; x < x2; x += step, up = !up) {
    d += ` Q${x + step / 2} ${y + (up ? -amp : amp)} ${Math.min(x + step, x2)} ${y}`;
  }
  return d;
}

export function DanceCover({ tone }: ArtProps) {
  const fills: Record<string, string> = Object.fromEntries(FLASHED.map(([c, r]) => [key(c, r), tone.line]));
  fills[key(...HIVE)] = tone.honey;
  const ahead = [at(2, 1), at(3, 1), at(4, 1), at(...HIVE)];
  return (
    <g>
      <Field tone={tone} fills={fills} />
      <path
        d={waggle(-10, 1.55 * S, at(0, 1).y)}
        fill="none"
        stroke={tone.line}
        strokeOpacity={0.45}
        strokeWidth={5}
        strokeDasharray="1 11"
        strokeLinecap="round"
      />
      <Trail points={[at(1.6, 1), ...ahead]} width={7} tone={tone} />
      {ahead.slice(0, -1).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={8} fill={tone.line} />
      ))}
      <Hive {...at(...HIVE)} tone={tone} />
      <Bee {...at(1.35, 0.92)} scale={1.3} rotate={-6} tone={tone} />
    </g>
  );
}

export function DanceMark({ tone }: ArtProps) {
  return (
    <g>
      <MarkTile tone={tone} />
      <path
        d={waggle(12, 88, 78, 7, 13)}
        fill="none"
        stroke={tone.line}
        strokeOpacity={0.5}
        strokeWidth={4}
        strokeDasharray="1 8"
        strokeLinecap="round"
      />
      <Bee x={50} y={48} scale={0.95} rotate={-8} tone={tone} />
    </g>
  );
}
