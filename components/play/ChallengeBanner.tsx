"use client";

import { Swords } from "lucide-react";
import { challengerName, type Challenge } from "@/lib/games/challenge";
import { formatShortClock } from "@/lib/games/format";
import type { GameConfig } from "@/lib/games/registry";

/**
 * Above the board when the page came from a friend's share: who sent it and
 * the number to beat. Full height before the first move, so the challenge is
 * the first thing read; a single line once play starts, out of the board's way.
 */
export default function ChallengeBanner({
  config,
  challenge,
  started,
}: {
  config: GameConfig;
  challenge: Challenge;
  started: boolean;
}) {
  const name = challengerName(challenge);
  const target = [
    challenge.won ? formatShortClock(challenge.elapsedMs) : null,
    challenge.won && challenge.versus
      ? `${challenge.versus.value} ${challenge.versus.unit}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (started) {
    return (
      <div
        className="hair-b flex items-center justify-center gap-2 bg-accent lg:mt-4"
        style={{
          padding: "7px 16px",
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--color-true)",
        }}
      >
        <Swords size={13} strokeWidth={2.2} aria-hidden />
        {challenge.won ? `Beat ${name}: ${target}` : `${name} didn't finish. Show them how.`}
      </div>
    );
  }

  return (
    <div
      className="anim-sheet flex items-center gap-3 bg-accent lg:mt-5"
      style={{ padding: "12px 16px", color: "var(--color-true)" }}
      role="status"
    >
      <span
        className="flex shrink-0 items-center justify-center bg-true"
        style={{ width: 36, height: 36, color: "var(--color-accent)" }}
        aria-hidden
      >
        <Swords size={19} strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 10,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}
        >
          {name} challenged you
        </div>
        <div className="display" style={{ fontSize: 18, lineHeight: 1.2, marginTop: 2 }}>
          {challenge.won
            ? `Solved this ${config.shortTitle} in ${target}. Can you beat it?`
            : `They couldn't crack this ${config.shortTitle}. Can you?`}
        </div>
      </div>
    </div>
  );
}
