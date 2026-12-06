import type { ReactNode } from "react";
import { hexPoints } from "../shared/art/parts";
import { HONEY, HONEY_PALE, INK, PAPER, STONE, STONE_EDGE, TILE } from "../shared/art/palette";
import { shapeOf, sumText, TRIES, type Term } from "./engine";

/**
 * Buzz's drawing pieces, shared by the board, the how-to demo and the editor's
 * preview, so all three look the same: a row of letter tiles, a finished sum on
 * one line, and the sum being answered.
 *
 * Plain HTML rather than SVG: these are mostly type, and the board's text
 * input has to sit right on top of the tiles.
 */

export type TileTone = "open" | "honey" | "revealed" | "faint";

/** Tile size that fits `answer` in `width` pixels, capped at `max`. */
export function tileSizeFor(answer: string, width: number, max: number) {
  const shape = shapeOf(answer);
  const letters = shape.reduce((a, b) => a + b, 0);
  const gaps = (letters - shape.length) * gapFor(max) + (shape.length - 1) * wordGapFor(max);
  return Math.max(12, Math.min(max, Math.floor((width - gaps) / letters)));
}

const gapFor = (size: number) => Math.max(2, Math.round(size / 10));
const wordGapFor = (size: number) => Math.round(size / 2.2);

/**
 * One tile per letter, a wider gap between words. `letters[i]` is what tile i
 * shows (spaces excluded from the count); `given` tiles are letters the game
 * filled in, drawn quieter than the reader's own.
 */
export function LetterTiles({
  answer,
  letters,
  size,
  tone = "open",
  given,
  caret,
  className,
}: {
  answer: string;
  letters: ReadonlyArray<string | undefined>;
  size: number;
  tone?: TileTone;
  given?: ReadonlySet<number>;
  /** Index of the tile the next letter lands in. */
  caret?: number;
  className?: string;
}) {
  const gap = gapFor(size);
  let i = 0;
  return (
    <div className={`flex ${className ?? ""}`} style={{ gap: wordGapFor(size) }} aria-hidden>
      {shapeOf(answer).map((length, w) => (
        <div key={w} className="flex" style={{ gap }}>
          {Array.from({ length }, () => {
            const index = i++;
            const letter = letters[index];
            const isCaret = caret === index;
            const isGiven = given?.has(index) ?? false;
            const fill =
              tone === "honey"
                ? HONEY
                : tone === "revealed"
                  ? STONE
                  : tone === "faint"
                    ? TILE
                    : isGiven
                      ? HONEY_PALE
                      : letter
                        ? PAPER
                        : TILE;
            const edge =
              tone === "open" && !isGiven && (letter || isCaret) ? INK : tone === "revealed" ? STONE_EDGE : "transparent";
            return (
              <span
                key={index}
                className="buzz-tile"
                style={{
                  width: size,
                  height: size,
                  borderRadius: Math.max(3, Math.round(size * 0.14)),
                  background: fill,
                  boxShadow: `inset 0 0 0 ${size >= 28 ? 2.5 : 1.5}px ${edge}`,
                  display: "grid",
                  placeItems: "center",
                  fontFamily: "var(--font-ui)",
                  fontWeight: 700,
                  fontSize: Math.round(size * 0.56),
                  lineHeight: 1,
                  textTransform: "uppercase",
                  color: isGiven ? "var(--color-ink-2)" : INK,
                  opacity: tone === "faint" ? 0.7 : 1,
                }}
              >
                {letter}
                {isCaret && tone === "open" && <span className="buzz-caret" style={{ height: size * 0.5 }} />}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** The sum as a reader reads it: "king − man + woman". */
export function SumWords({ terms, size }: { terms: Term[]; size: number }) {
  return (
    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: size, lineHeight: 1.15 }}>
      {sumText(terms)}
    </span>
  );
}

/** Three little cells of comb: honey for each try left. */
export function TryPips({ left, size = 14 }: { left: number; size?: number }) {
  return (
    <span className="inline-flex" style={{ gap: 3 }} aria-label={`${left} of ${TRIES} tries left`}>
      {Array.from({ length: TRIES }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
          <polygon
            points={hexPoints(10, 10, 8.5)}
            fill={i < left ? HONEY : PAPER}
            stroke={INK}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

/**
 * A sum on one line: the words, then the answer's tiles. Finished sums show
 * the answer (honey if earned, grey if filled in) and their points; sums still
 * to come show empty tiles and hide their words, since they may give away
 * earlier answers.
 */
export function SumLine({
  terms,
  answer,
  state,
  points,
  label,
  fresh = false,
}: {
  terms: Term[];
  answer: string;
  state: "key" | "earned" | "revealed" | "ahead";
  points?: number;
  /** The tag on the left: "Key", or the sum's number. */
  label: string;
  /** Just finished — pops in. */
  fresh?: boolean;
}) {
  const ahead = state === "ahead";
  const size = tileSizeFor(answer, 150, 18);
  return (
    <div
      className={`flex items-center gap-2 ${fresh ? "buzz-pop" : ""}`}
      style={{ minHeight: 26, opacity: ahead ? 0.55 : 1 }}
    >
      <span
        className="shrink-0 text-center"
        style={{
          width: 26,
          fontFamily: "var(--font-ui)",
          fontWeight: 700,
          fontSize: 9.5,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--color-ink-2)",
        }}
      >
        {label}
      </span>
      <span
        className="min-w-0 flex-1 truncate"
        style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: ahead ? "var(--color-mute)" : INK }}
      >
        {ahead ? "· · ·" : `${sumText(terms)} =`}
      </span>
      <LetterTiles
        answer={answer}
        letters={ahead ? [] : [...answer.replace(/ /g, "")]}
        size={size}
        tone={state === "ahead" ? "faint" : state === "revealed" ? "revealed" : "honey"}
      />
      <span
        className="shrink-0 text-right"
        style={{
          width: 18,
          fontFamily: "var(--font-ui)",
          fontWeight: 700,
          fontSize: 12,
          fontVariantNumeric: "tabular-nums",
          color: points ? INK : "var(--color-mute)",
        }}
      >
        {points === undefined ? "" : `+${points}`}
      </span>
    </div>
  );
}

/**
 * The sum being answered: big words, big tiles, tries left, the misses so
 * far, and the hint once it's been earned. `children` lays over the tiles —
 * the board puts its text input there.
 */
export function ActiveSum({
  terms,
  answer,
  letters,
  given,
  caret,
  misses,
  hint,
  width,
  shake,
  worth,
  children,
}: {
  terms: Term[];
  answer: string;
  letters: ReadonlyArray<string | undefined>;
  given: ReadonlySet<number>;
  caret?: number;
  misses: readonly string[];
  hint?: string;
  /** Room for the tiles, in pixels. */
  width: number;
  /** Change to shake the tiles once, for a miss. */
  shake?: number;
  /** Points a right answer on this try would earn. */
  worth?: number;
  children?: ReactNode;
}) {
  const size = tileSizeFor(answer, width, 40);
  return (
    <div className="grid justify-items-center gap-2.5 bg-paper" style={{ padding: "12px 8px", border: "1px solid var(--hair)" }}>
      <div className="text-center">
        <SumWords terms={terms} size={21} /> <span style={{ fontFamily: "var(--font-display)", fontSize: 21 }}>=</span>
      </div>
      <div className="relative">
        <LetterTiles
          key={shake}
          className={shake ? "buzz-shake" : undefined}
          answer={answer}
          letters={letters}
          given={given}
          caret={caret}
          size={size}
        />
        {children}
      </div>
      <div className="flex min-h-[18px] items-center gap-2.5">
        <TryPips left={TRIES - misses.length} />
        {worth !== undefined && (
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
            }}
          >
            Worth {worth}
          </span>
        )}
        {misses.map((m) => (
          <span
            key={m}
            style={{
              fontFamily: "var(--font-ui)",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              textDecoration: "line-through",
              color: "var(--color-mute)",
            }}
          >
            {m}
          </span>
        ))}
      </div>
      {hint && (
        <div
          className="bg-tint text-center"
          style={{ padding: "6px 10px", fontFamily: "var(--font-text)", fontStyle: "italic", fontSize: 14, color: INK }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}

/** Keyframes for the tiles, mounted once by whoever draws them. */
export const SUMS_CSS = `
.buzz-tile { transition: background-color 160ms var(--ease), box-shadow 160ms var(--ease); position: relative; }
.buzz-caret { display: block; width: 2px; background: ${INK}; animation: buzz-blink 1s steps(1) infinite; }
.buzz-shake { animation: buzz-shake 380ms var(--ease); }
.buzz-pop { animation: buzz-pop 520ms var(--ease); }
@keyframes buzz-blink { 50% { opacity: 0; } }
@keyframes buzz-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-7px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(2px); }
}
@keyframes buzz-pop {
  from { background: ${HONEY_PALE}; transform: scale(1.03); }
  to { background: transparent; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .buzz-tile { transition: none; }
  .buzz-caret, .buzz-shake, .buzz-pop { animation: none; }
}
`;
