import { Bee, RADIUS, S, STROKE, Trail } from "../shared/art/parts";
import { INK } from "../shared/art/palette";
import { at, Field, key, MarkTile, type ArtProps } from "../shared/art/scene";

/**
 * Buzz's cover and mark, drawn as the board's letter tiles: a sum on the top
 * row, its answer in honey under it, and the next answer half typed as the bee
 * flies off.
 */

/** Row 0: the sum. Row 1: the answer. Row 2: the next one, being typed. */
const SUM = ["B", "E", "E", "+", "W", "A", "X"];
const ANSWER = ["B", "E", "E", "S", "W", "A", "X"];
const TYPING = ["H", "O", "N", "", ""];

/**
 * Block letters as strokes, in a 10 × 14 box. Paths rather than SVG text,
 * because `next/og` (the share images) can't draw text nodes — and strokes
 * carry the same line weight as the rest of the art.
 */
const GLYPHS: Record<string, string> = {
  A: "M0.5 14 L5 0 L9.5 14 M2.2 9 H7.8",
  B: "M1 7 V0 H5.5 C8 0 9 1.5 9 3.5 C9 5.5 8 7 5.5 7 H1 V14 H6 C8.5 14 10 12.5 10 10.5 C10 8.5 8.5 7 6 7",
  E: "M9 0 H1 V14 H9 M1 7 H7",
  H: "M1 0 V14 M9 0 V14 M1 7 H9",
  N: "M1 14 V0 L9 14 V0",
  O: "M5 0 C8 0 10 3 10 7 C10 11 8 14 5 14 C2 14 0 11 0 7 C0 3 2 0 5 0 Z",
  S: "M9 2 C8 0.6 6.6 0 5 0 C2.6 0 1 1.5 1 3.5 C1 5.5 2.6 6.3 5 7 C7.4 7.7 9 8.5 9 10.5 C9 12.5 7.4 14 5 14 C3.4 14 2 13.4 1 12",
  W: "M0 0 L2.5 14 L5 4 L7.5 14 L10 0",
  X: "M1 0 L9 14 M9 0 L1 14",
  "+": "M5 2 V12 M0 7 H10",
};

/** A letter centred on (x, y), `height` tall, stroked `weight` thick. */
export function StrokeLetter({
  x,
  y,
  letter,
  color,
  height = 46,
  weight = 9,
}: {
  x: number;
  y: number;
  letter: string;
  color: string;
  height?: number;
  weight?: number;
}) {
  const d = GLYPHS[letter];
  if (!d) return null;
  const k = height / 14;
  return (
    <g transform={`translate(${x - 5 * k} ${y - 7 * k}) scale(${k})`}>
      <path d={d} fill="none" stroke={color} strokeWidth={weight / k} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A letter centred on cell (c, r). */
function Letter({ c, r, text, fill }: { c: number; r: number; text: string; fill: string }) {
  return <StrokeLetter {...at(c, r)} letter={text} color={fill} />;
}

export function BuzzCover({ tone }: ArtProps) {
  const fills: Record<string, string> = {
    [key(3, 0)]: "none",
    [key(5, 2)]: "none",
    [key(6, 2)]: "none",
  };
  ANSWER.forEach((_, c) => (fills[key(c, 1)] = tone.honey));
  const caret = at(3, 2);

  return (
    <g>
      <Field tone={tone} fills={fills} />
      {SUM.map((ch, c) => (
        <Letter key={`s${c}`} c={c} r={0} text={ch} fill={tone.line} />
      ))}
      {ANSWER.map((ch, c) => (
        <Letter key={`a${c}`} c={c} r={1} text={ch} fill={INK} />
      ))}
      {TYPING.map((ch, c) => ch && <Letter key={`t${c}`} c={c} r={2} text={ch} fill={tone.line} />)}
      {/* The next tile waits for a letter: outlined, with a caret. */}
      <rect
        x={3 * S + 4}
        y={2 * S + 4}
        width={S - 8}
        height={S - 8}
        rx={RADIUS}
        fill="none"
        stroke={tone.line}
        strokeWidth={STROKE}
      />
      <line x1={caret.x} y1={caret.y - 24} x2={caret.x} y2={caret.y + 24} stroke={tone.line} strokeWidth={STROKE} strokeLinecap="round" />
      <Trail points={[at(4.6, 2.3), at(5.3, 2.05), at(5.8, 1.75)]} dashed tone={tone} />
      <Bee {...at(6.1, 2.1)} scale={1.15} rotate={-18} tone={tone} />
    </g>
  );
}

export function BuzzMark({ tone }: ArtProps) {
  // One honey letter tile, the bee taking off from its corner.
  return (
    <g>
      <MarkTile tone={tone} />
      <rect x={16} y={30} width={54} height={54} rx={9} fill={tone.honey} stroke={tone.line} strokeWidth={STROKE} />
      <StrokeLetter x={43} y={57} letter="B" color={INK} height={28} weight={6} />
      <Bee x={72} y={28} scale={0.5} rotate={-20} tone={tone} />
    </g>
  );
}
