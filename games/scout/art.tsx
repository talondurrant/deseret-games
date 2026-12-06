import { Bee, Flower, Hive, Stone, Trail } from "../shared/art/parts";
import { HONEY } from "../shared/art/palette";
import { at, Field, MarkTile, type ArtProps } from "../shared/art/scene";

/**
 * Scout's cover and mark: a closed trail out of the hive, every flower beside
 * it touched exactly as often as it has petals.
 */

const LOOP: Array<[number, number]> = [
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 0],
  [4, 0],
  [5, 0],
  [5, 1],
  [5, 2],
  [4, 2],
  [3, 2],
  [2, 2],
  [1, 2],
];

// Petal counts match the loop above, so the art is a solved puzzle.
const FLOWERS: Array<[number, number, number]> = [
  [4, 1, 4],
  [2, 0, 2],
  [6, 1, 1],
  [0, 2, 1],
];

export function ScoutCover({ tone }: ArtProps) {
  return (
    <g>
      <Field tone={tone} />
      <Stone {...at(0, 0)} variant={2} tone={tone} />
      <Stone {...at(6, 2)} variant={1} tone={tone} />
      <Trail points={LOOP.map(([c, r]) => at(c, r))} closed tone={tone} />
      <Hive {...at(...LOOP[0])} home tone={tone} />
      {FLOWERS.map(([c, r, petals]) => (
        <Flower key={`${c},${r}`} {...at(c, r)} petals={petals} filled={petals} state="done" tone={tone} />
      ))}
      <Bee {...at(6.05, 0.05)} scale={1.1} rotate={-14} tone={tone} />
    </g>
  );
}

export function ScoutMark({ tone }: ArtProps) {
  return (
    <g>
      <MarkTile tone={tone} />
      <path d="M14 84 C 14 54, 34 40, 50 40" fill="none" stroke={tone.line} strokeWidth={13} strokeLinecap="round" />
      <path d="M14 84 C 14 54, 34 40, 50 40" fill="none" stroke={HONEY} strokeWidth={6} strokeLinecap="round" />
      <g transform="translate(56 48) scale(0.82) translate(-50 -50)">
        <Flower x={50} y={50} petals={5} filled={5} state="done" tone={tone} />
      </g>
    </g>
  );
}
