import { HONEY, HONEY_DEEP, INK, TONES, WARN, WARN_PALE, type Tone } from "./palette";

/**
 * The drawing parts every game is built from: one tile, one hive, one bee, one
 * flower, one stone, one trail. Boards and cover art both draw with these, at
 * the same scale and stroke, which is what makes the games look like a set.
 *
 * Everything is in board units, where one cell is `S` wide. Parts are plain
 * SVG with no hooks or ids, so they render anywhere — client boards, server
 * pages, and `next/og` images.
 */

/** One cell, in board units. */
export const S = 100;
/** The gutter between tiles. Hive draws its walls in it. */
export const GAP = 8;
/** Tile corner radius. */
export const RADIUS = 12;
/** The one outline weight for bees, hives, flowers. */
export const STROKE = 5;
/** A closed Hive wall, and the board's outer frame. */
export const WALL = 10;

const paper = TONES.paper;

/** The six corners of a pointy-top hexagon. */
export function hexPoints(cx: number, cy: number, r: number, flat = false) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + (flat ? 0 : Math.PI / 6);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

/** A tile filling the cell whose top-left corner is (x, y). */
export function Tile({
  x,
  y,
  fill,
  inset = GAP / 2,
  ...rest
}: {
  x: number;
  y: number;
  fill: string;
  inset?: number;
} & Omit<React.SVGProps<SVGRectElement>, "x" | "y" | "fill">) {
  return (
    <rect
      x={x + inset}
      y={y + inset}
      width={S - inset * 2}
      height={S - inset * 2}
      rx={RADIUS}
      fill={fill}
      {...rest}
    />
  );
}

/** The faint comb hexagon pressed into a honey-filled tile. */
export function Comb({ x, y, r = 20, color = HONEY_DEEP }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <polygon
      points={hexPoints(x, y, r)}
      fill="none"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinejoin="round"
    />
  );
}

/**
 * The hive: a honey hexagon with its door. `home` fills the door, for the
 * moment the bee (or the trail) has left it.
 */
export function Hive({
  x,
  y,
  r = 32,
  home = false,
  tone = paper,
}: {
  x: number;
  y: number;
  r?: number;
  home?: boolean;
  tone?: Tone;
}) {
  return (
    <g>
      <polygon
        points={hexPoints(x, y, r)}
        fill={HONEY}
        stroke={tone.line}
        strokeWidth={STROKE + 1}
        strokeLinejoin="round"
      />
      <polygon
        points={hexPoints(x, y, r * 0.48)}
        fill={home ? tone.line : "none"}
        stroke={tone.line}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * The bee, centred on (x, y), facing right. At scale 1 it spans about 70
 * units — most of a cell. Body and stripes keep their colours on every ground;
 * only the outline follows the tone.
 */
export function Bee({
  x = 0,
  y = 0,
  scale = 1,
  rotate = 0,
  tone = paper,
}: {
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
  tone?: Tone;
}) {
  const line = tone.line;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Wings behind the body */}
      <ellipse cx={-9} cy={-19} rx={12} ry={15} transform="rotate(-20 -9 -19)" fill={tone.blank} stroke={line} strokeWidth={4} />
      <ellipse cx={6} cy={-20} rx={11} ry={14} transform="rotate(18 6 -20)" fill={tone.blank} stroke={line} strokeWidth={4} />
      {/* Stinger */}
      <path d="M-22 0 L-33 0" stroke={line} strokeWidth={STROKE} strokeLinecap="round" />
      {/* Body */}
      <ellipse cx={-1} cy={0} rx={23} ry={17} fill={HONEY} stroke={line} strokeWidth={STROKE} />
      <path d="M-8 -14.5 L-8 14.5 M6 -15 L6 15" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />
      {/* Head, eye, antennae */}
      <path d="M27 -8 Q30 -20 38 -22 M23 -9 Q22 -21 28 -27" fill="none" stroke={line} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={25} cy={0} r={10.5} fill={INK} stroke={line} strokeWidth={line === INK ? 0 : 3} />
      <circle cx={28.5} cy={-3} r={2.8} fill="#ffffff" />
    </g>
  );
}

export type FlowerState = "open" | "done" | "over";

/**
 * A flower with `petals` petals, `filled` of them honey. `label` sits in the
 * centre (Scout puts the petals still wanted there). Zero petals draws a closed
 * bud on a stem.
 */
export function Flower({
  x,
  y,
  petals,
  filled = 0,
  state = "open",
  label,
  tone = paper,
}: {
  x: number;
  y: number;
  petals: number;
  filled?: number;
  state?: FlowerState;
  label?: string;
  tone?: Tone;
}) {
  const over = state === "over";
  const stroke = over ? WARN : tone.line;

  if (petals === 0) {
    return (
      <g>
        <path d={`M${x} ${y + 30} L${x} ${y + 8}`} stroke={stroke} strokeWidth={STROKE} strokeLinecap="round" />
        <path
          d={`M${x - 3} ${y + 22} Q${x - 16} ${y + 22} ${x - 18} ${y + 12}`}
          fill="none"
          stroke={stroke}
          strokeWidth={STROKE - 1}
          strokeLinecap="round"
        />
        <path
          d={`M${x} ${y - 26} C${x + 18} ${y - 10} ${x + 14} ${y + 10} ${x} ${y + 10} C${x - 14} ${y + 10} ${x - 18} ${y - 10} ${x} ${y - 26} Z`}
          fill={over ? WARN_PALE : tone.blank}
          stroke={stroke}
          strokeWidth={STROKE}
          strokeLinejoin="round"
        />
        {label && <Label x={x} y={y - 6} text={label} fill={WARN} size={18} />}
      </g>
    );
  }

  const done = state === "done";
  // Three or four petals ring the centre. One or two fan upward from a head
  // raised on a stem, so a sparse flower still reads as a flower.
  const sparse = petals <= 2;
  const cy = sparse ? y - 6 : y;
  const angles = sparse ? (petals === 1 ? [0] : [-52, 52]) : Array.from({ length: petals }, (_, i) => (360 / petals) * i);
  return (
    <g>
      {sparse && (
        <path
          d={`M${x} ${cy + 14} L${x} ${y + 36} M${x} ${y + 28} Q${x + 14} ${y + 28} ${x + 18} ${y + 16}`}
          fill="none"
          stroke={stroke}
          strokeWidth={STROKE - 1}
          strokeLinecap="round"
        />
      )}
      {angles.map((angle, i) => (
        <ellipse
          key={i}
          cx={x}
          cy={cy - 24}
          rx={16}
          ry={18}
          transform={`rotate(${angle} ${x} ${cy})`}
          fill={i < filled ? tone.honey : tone.blank}
          stroke={stroke}
          strokeWidth={STROKE}
        />
      ))}
      <circle
        cx={x}
        cy={cy}
        r={16}
        fill={over ? WARN : done ? tone.line : tone.blank}
        stroke={stroke}
        strokeWidth={STROKE}
      />
      {label && <Label x={x} y={cy} text={label} fill={over ? "#ffffff" : tone.line} size={19} />}
    </g>
  );
}

/** A number on the board, in the UI face. */
export function Label({ x, y, text, fill, size }: { x: number; y: number; text: string; fill: string; size: number }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fill={fill}
      style={{ fontFamily: "var(--font-ui), system-ui, sans-serif", fontWeight: 700, fontSize: size, pointerEvents: "none" }}
    >
      {text}
    </text>
  );
}

/** A rock that fills its cell. `variant` picks the shape, so a field of them isn't uniform. */
export function Stone({ x, y, variant = 0, tone = paper }: { x: number; y: number; variant?: number; tone?: Tone }) {
  const tilt = ((variant * 37) % 40) - 20;
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <ellipse cx={x - 4} cy={y + 5} rx={30} ry={22} fill={tone.stone} stroke={tone.stoneEdge} strokeWidth={STROKE} />
      {variant % 2 === 0 && (
        <ellipse cx={x + 17} cy={y - 14} rx={13} ry={10} fill={tone.stone} stroke={tone.stoneEdge} strokeWidth={STROKE} />
      )}
    </g>
  );
}

/**
 * A flight or a trail through cell centres: an outlined honey line. `dashed`
 * draws the faint dotted path a bee leaves behind.
 */
export function Trail({
  points,
  closed = false,
  width = 14,
  dashed = false,
  tone = paper,
  className,
}: {
  points: Array<{ x: number; y: number }>;
  closed?: boolean;
  width?: number;
  dashed?: boolean;
  tone?: Tone;
  className?: string;
}) {
  if (points.length < 2) return null;
  const pts = (closed ? [...points, points[0]] : points).map((p) => `${p.x},${p.y}`).join(" ");
  if (dashed) {
    return (
      <polyline
        points={pts}
        fill="none"
        stroke={tone.line}
        strokeOpacity={0.45}
        strokeWidth={5}
        strokeDasharray="1 13"
        strokeLinecap="round"
        strokeLinejoin="round"
        pointerEvents="none"
      />
    );
  }
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
      <polyline points={pts} stroke={tone.line} strokeWidth={width * 2} />
      <polyline points={pts} stroke={HONEY} strokeWidth={width} className={className} />
    </g>
  );
}
