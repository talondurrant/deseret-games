import type { PlayResult, ResultSummary } from "./playStore";
import { formatShortClock } from "./format";
import type { PuzzleDate } from "./date";

/**
 * A shared result, carried in the link a reader sends a friend:
 * /games/hive/2026-12-06/vs/<token>. The friend plays the same puzzle with the
 * sharer's numbers beside the clock, then gets a head-to-head on results.
 *
 * Self-contained by design: no server state, nothing to look up, so a link
 * works from a guest's phone as well as a signed-in account. It can be forged,
 * which costs nothing here: it only ever changes what the forger's friend sees.
 */
export interface Challenge {
  /** Sharer's display name; absent reads as "A friend". */
  name?: string;
  won: boolean;
  elapsedMs: number;
  /** The game's headline number, compared before time. */
  versus?: Versus;
  /** The sharer's results-card stats, shown side by side with the friend's. */
  stats: Array<{ label: string; value: string }>;
}

export type Versus = NonNullable<ResultSummary["versus"]>;

const NAME_MAX = 24;

/** Wire shape: short keys, because it lives in a URL people paste. */
interface Wire {
  n?: string;
  w: 0 | 1;
  /** Seconds. */
  t: number;
  /** [label, value, lowerWins, unit]. */
  v?: [string, number, 0 | 1, string?];
  s?: Array<[string, string]>;
}

export function encodeChallenge(c: Challenge): string {
  const wire: Wire = {
    w: c.won ? 1 : 0,
    t: Math.round(c.elapsedMs / 1000),
  };
  const name = cleanName(c.name);
  if (name) wire.n = name;
  if (c.versus) wire.v = [c.versus.label, c.versus.value, c.versus.lowerWins ? 1 : 0, c.versus.unit];
  if (c.stats.length) wire.s = c.stats.slice(0, 2).map(({ label, value }) => [label, value]);
  return toBase64Url(JSON.stringify(wire));
}

/** Tolerant: a mangled or hand-edited token reads as no challenge at all. */
export function decodeChallenge(token: string): Challenge | null {
  try {
    const wire = JSON.parse(fromBase64Url(token)) as Partial<Wire>;
    if (typeof wire.t !== "number" || !Number.isFinite(wire.t) || wire.t < 0) return null;
    const versus =
      Array.isArray(wire.v) && typeof wire.v[0] === "string" && typeof wire.v[1] === "number"
        ? { label: wire.v[0].slice(0, 24), value: wire.v[1], unit: typeof wire.v[3] === "string" ? wire.v[3].slice(0, 12) : wire.v[0].toLowerCase(), lowerWins: wire.v[2] === 1 }
        : undefined;
    const stats = Array.isArray(wire.s)
      ? wire.s
          .filter((p) => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string")
          .slice(0, 2)
          .map(([label, value]) => ({ label: label.slice(0, 24), value: value.slice(0, 24) }))
      : [];
    return {
      name: cleanName(wire.n),
      won: wire.w === 1,
      elapsedMs: Math.min(wire.t, 99 * 3600) * 1000,
      versus,
      stats,
    };
  } catch {
    return null;
  }
}

export function challengePath(gameId: string, date: PuzzleDate, token: string): string {
  return `/games/${gameId}/${date}/vs/${token}`;
}

export function challengerName(c: Challenge): string {
  return c.name ?? "A friend";
}

/** How a finished reader's result stacks up against the challenge. */
export interface Verdict {
  outcome: "win" | "lose" | "tie";
  /** What decided it, for the results line: "by 0:27", "by 12 pts". */
  margin: string | null;
}

/**
 * Solving beats not solving; then the game's headline number, if it has one;
 * then the clock. Two unsolved results tie — nobody wins a give-up.
 */
export function judge(
  mine: PlayResult,
  versus: Versus | undefined,
  theirs: Challenge,
): Verdict {
  if (mine.won !== theirs.won) return { outcome: mine.won ? "win" : "lose", margin: null };
  if (!mine.won) return { outcome: "tie", margin: null };

  if (versus && theirs.versus && versus.label === theirs.versus.label) {
    const diff = versus.value - theirs.versus.value;
    if (diff !== 0) {
      const better = versus.lowerWins ? diff < 0 : diff > 0;
      return {
        outcome: better ? "win" : "lose",
        margin: `by ${Math.abs(diff)} ${versus.unit}`,
      };
    }
  }

  // Compare at the precision the link carries.
  const a = Math.round(mine.elapsedMs / 1000);
  const b = Math.round(theirs.elapsedMs / 1000);
  if (a === b) return { outcome: "tie", margin: null };
  return {
    outcome: a < b ? "win" : "lose",
    margin: `by ${formatShortClock(Math.abs(a - b) * 1000)}`,
  };
}

function cleanName(name: unknown): string | undefined {
  if (typeof name !== "string") return undefined;
  const trimmed = name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  return trimmed || undefined;
}

// UTF-8 safe base64url, the same on the server and in the browser.
function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(token: string): string {
  const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
}
