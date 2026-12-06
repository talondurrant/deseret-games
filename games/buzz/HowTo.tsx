"use client";

import DemoPlayer, { type DemoBeat, type DemoFrame } from "../shared/Demo";
import { parseSum, type Term } from "./engine";
import { ActiveSum, SumLine, SUMS_CSS } from "./Sums";

/**
 * Buzz's how-to demo, from the Babies chain: the key, then `baby + cow` right
 * first time, then `calf − cow + leg` — built on that answer — missed once
 * (TENDON), hinted, and got on the second try. Drawn with the board's own rows
 * and tiles.
 */

const KEY = { terms: parseSum("human - adult"), answer: "baby" };
const COW = { terms: parseSum("baby + cow"), answer: "calf" };
const LEG = { terms: parseSum("calf - cow + leg"), answer: "muscle", hint: "Not the animal — the one at the back of your leg." };

const BEATS: DemoBeat[] = [
  { title: "Start from the key", text: "Each day's chain starts from one solved sum." },
  { title: "Type the answer", text: "Baby + cow is a calf. One tile per letter — buzz in first try for 3 points." },
  { title: "Build on it", text: "Later sums use earlier answers. Missed? A hint shows; a second miss fills in the first letter." },
  { title: "Harder as you go", text: "3, 2 or 1 point by try, plus a bonus that grows down the run — the fifth sum is worth up to 7." },
];

interface Line {
  terms: Term[];
  answer: string;
  state: "key" | "earned";
  points?: number;
  label: string;
}

interface Frame extends DemoFrame {
  lines: Line[];
  active?: { terms: Term[]; answer: string; typed: string; misses: string[]; hint?: string };
}

const keyLine: Line = { ...KEY, state: "key", label: "Key" };
const cowLine: Line = { ...COW, state: "earned", points: 3, label: "1" };
const legLine: Line = { ...LEG, state: "earned", points: 3, label: "2" };

function script(): Frame[] {
  const frames: Frame[] = [];
  const type = (beat: number, lines: Line[], sum: typeof LEG | typeof COW, word: string, misses: string[], hint?: string) => {
    for (let n = 1; n <= word.length; n++) {
      frames.push({ beat, ms: 300, lines, active: { ...sum, typed: word.slice(0, n), misses, hint } });
    }
    frames[frames.length - 1].ms = 700;
  };

  frames.push({ beat: 0, ms: 2600, lines: [keyLine], active: { ...COW, typed: "", misses: [] } });
  type(1, [keyLine], COW, "calf", []);
  frames.push({ beat: 1, ms: 1400, lines: [keyLine, cowLine] });
  frames.push({ beat: 2, ms: 900, lines: [cowLine], active: { ...LEG, typed: "", misses: [] } });
  type(2, [cowLine], LEG, "tendon", []);
  frames.push({ beat: 2, ms: 2200, lines: [cowLine], active: { ...LEG, typed: "", misses: ["tendon"], hint: LEG.hint } });
  type(2, [cowLine], LEG, "muscle", ["tendon"], LEG.hint);
  frames.push({ beat: 3, ms: 3400, lines: [keyLine, cowLine, legLine] });
  return frames;
}

const FRAMES = script();

export default function BuzzHowTo() {
  return (
    <DemoPlayer
      beats={BEATS}
      frames={FRAMES}
      label="Word math: human minus adult is baby. Baby plus cow is calf, first try. Calf minus cow plus leg: tendon is wrong, a hint appears, then muscle is right."
      render={(f) => (
        <div className="flex h-full flex-col justify-center gap-1.5">
          <style>{SUMS_CSS}</style>
          {f.lines.map((line) => (
            <SumLine key={line.label} {...line} />
          ))}
          {f.active && (
            <ActiveSum
              terms={f.active.terms}
              answer={f.active.answer}
              letters={[...f.active.typed]}
              given={new Set()}
              caret={f.active.typed.length < f.active.answer.length ? f.active.typed.length : undefined}
              misses={f.active.misses}
              hint={f.active.hint}
              width={220}
              shake={f.active.misses.length}
            />
          )}
        </div>
      )}
    />
  );
}
