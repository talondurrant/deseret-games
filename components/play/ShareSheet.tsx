"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Link2, Mail, MessageCircle, Share, X } from "lucide-react";
import { GameMark } from "@/components/ui/GameArt";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";
import type { ResultSummary } from "@/lib/games/playStore";
import type { GameConfig } from "@/lib/games/registry";
import type { DayResult } from "@/components/hub/useHubModel";

/**
 * Share a result, or the whole day's. What goes out is a spoiler-free recap —
 * the games' emoji lines, times and the streak — and a link that unfurls over
 * the cover art. The card previews exactly what gets sent, tiles landing one
 * by one, so sending it feels like something.
 *
 * Bottom sheet on mobile, centered modal on desktop, like the help sheet.
 */
export default function ShareSheet({
  config,
  date,
  won,
  elapsedMs,
  summary,
  streak,
  day,
  total,
  startWithDay = false,
  onClose,
}: {
  config: GameConfig;
  date: PuzzleDate;
  won: boolean;
  elapsedMs: number;
  summary: ResultSummary;
  streak: number;
  /** Today's finished puzzles, this one included; omit off today. */
  day?: DayResult[];
  /** How many puzzles are in today's set. */
  total: number;
  /** Open on the day rather than this puzzle (the set was just finished). */
  startWithDay?: boolean;
  onClose(): void;
}) {
  // A day of one is just this puzzle: only offer the day once there's more.
  const canShareDay = !!day && day.length > 1;
  const [scope, setScope] = useState<"puzzle" | "day">(canShareDay && startWithDay ? "day" : "puzzle");

  const payload =
    scope === "day" && canShareDay
      ? dayPayload(date, day, total, streak)
      : puzzlePayload(config, date, won, elapsedMs, summary, streak);

  return (
    <Sheet
      payload={payload}
      onClose={onClose}
      toggle={
        canShareDay ? (
          <div className="mt-4 grid grid-cols-2" style={{ border: "1.5px solid var(--color-ink)" }} role="tablist">
            {(["puzzle", "day"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={scope === s}
                onClick={() => setScope(s)}
                className={scope === s ? "bg-ink text-paper" : "text-ink hover:bg-tint"}
                style={{ height: 36, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 13 }}
              >
                {s === "puzzle" ? config.shortTitle : `Today · ${day.length} of ${total}`}
              </button>
            ))}
          </div>
        ) : null
      }
    />
  );
}

/** Share every puzzle finished today at once — from the hub. */
export function DayShareSheet({
  date,
  day,
  total,
  streak,
  onClose,
}: {
  date: PuzzleDate;
  day: DayResult[];
  total: number;
  streak: number;
  onClose(): void;
}) {
  return <Sheet payload={dayPayload(date, day, total, streak)} onClose={onClose} />;
}

/** Everything the sheet needs to preview and send one recap. */
interface Payload {
  key: string;
  heading: string;
  /** Preview header: art, title, meta line, and the big figure on the right. */
  mark: ReactNode;
  title: string;
  meta: string;
  figure: string;
  /** The recap body — shown in the preview, and sent under the header line. */
  lines: string[];
  /** The first line of what's sent. */
  header: string;
  path: string;
  shareTitle: string;
  emailSubject: string;
  footnote: string;
}

function puzzlePayload(
  config: GameConfig,
  date: PuzzleDate,
  won: boolean,
  elapsedMs: number,
  summary: ResultSummary,
  streak: number,
): Payload {
  const tally = [
    won ? `⏱ ${formatShortClock(elapsedMs)}` : "😵 Stumped me",
    streak > 1 ? `🔥 ${streak}-day streak` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    key: `puzzle:${config.id}`,
    heading: won ? "Show it off" : "Misery loves company",
    mark: <GameMark gameId={config.id} size={32} />,
    title: config.title,
    meta: `Deseret News · ${formatShortDate(date)}`,
    figure: won ? formatShortClock(elapsedMs) : "—",
    lines: [...(summary.share ?? []), tally],
    header: `Deseret News ${config.title} · ${formatShortDate(date)}`,
    // The dated puzzle, so whoever opens it later plays the same one.
    path: `/games/${config.id}/${date}`,
    shareTitle: `${config.title} · ${formatShortDate(date)}`,
    emailSubject: `My ${config.title} · ${formatShortDate(date)}`,
    footnote: "No spoilers: the link opens this puzzle fresh.",
  };
}

/**
 * The whole day: a line per finished game with its time, under it the game's
 * tile rows (the emoji grids — the stat lines would make it a wall of text),
 * then the tally and the streak.
 */
function dayPayload(date: PuzzleDate, day: DayResult[], total: number, streak: number): Payload {
  const solved = day.filter((r) => r.won).length;
  const lines = day.flatMap((r) => [
    `${r.won ? "✅" : "❌"} ${r.config.title}${r.won ? ` · ${formatShortClock(r.elapsedMs)}` : ""}`,
    ...r.share.filter(isTileRow),
  ]);
  const tally = [
    `${solved}/${total} solved`,
    streak > 1 && solved === total ? `🔥 ${streak}-day streak` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    key: "day",
    heading: solved === total ? "A clean sweep" : "Today's puzzles",
    mark: (
      <div className="flex shrink-0 -space-x-2">
        {day.map((r) => (
          <GameMark key={r.config.id} gameId={r.config.id} size={26} />
        ))}
      </div>
    ),
    title: "Today's puzzles",
    meta: `Deseret News · ${formatShortDate(date)}`,
    figure: `${solved}/${total}`,
    lines: [...lines, tally],
    header: `Deseret News Games · ${formatShortDate(date)}`,
    path: "/",
    shareTitle: `Deseret News Games · ${formatShortDate(date)}`,
    emailSubject: `My Deseret News Games · ${formatShortDate(date)}`,
    footnote: "No spoilers: the link opens the puzzles fresh.",
  };
}

function Sheet({ payload, toggle, onClose }: { payload: Payload; toggle?: ReactNode; onClose(): void }) {
  const [sent, setSent] = useState<"copied" | "link" | "shared" | null>(null);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(reset.current);
    };
  }, [onClose]);

  const url = `${window.location.origin}${payload.path}`;
  const text = [payload.header, ...payload.lines].join("\n");
  const full = `${text}\n${url}`;

  const flash = (what: NonNullable<typeof sent>) => {
    setSent(what);
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setSent(null), 2200);
  };

  const copy = async (what: "copied" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "link" ? url : full);
      flash(what);
    } catch {
      // Clipboard blocked: the other buttons still work.
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: payload.shareTitle, text, url });
      flash("shared");
    } catch {
      // Dismissed.
    }
  };

  const encoded = encodeURIComponent(full);

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="anim-sheet max-h-[92dvh] w-full overflow-y-auto bg-paper sm:w-[420px]"
        style={{ boxShadow: "var(--shadow-3)", padding: "22px 20px 26px" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Share your result"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="eyebrow">Share your result</div>
            <h2 className="display dot" style={{ marginTop: 6, fontSize: 26, lineHeight: 1.05 }}>
              {payload.heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 p-1 text-ink-2 transition-colors hover:text-true"
          >
            <X size={20} strokeWidth={1.7} />
          </button>
        </div>

        {toggle}

        {/* Exactly what gets sent. Keyed so switching scope replays the tiles. */}
        <div
          key={payload.key}
          className="mt-4"
          style={{ border: "2px solid var(--color-ink)", boxShadow: "4px 4px 0 var(--color-accent)" }}
        >
          <div className="hair-b flex items-center gap-3 bg-tint" style={{ padding: "10px 14px" }}>
            {payload.mark}
            <div className="min-w-0 flex-1">
              <div className="display" style={{ fontSize: 16, lineHeight: 1.1 }}>
                {payload.title}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 10,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--color-ink-2)",
                }}
              >
                {payload.meta}
              </div>
            </div>
            <div className="display" style={{ fontSize: 22 }}>
              {payload.figure}
            </div>
          </div>
          <div style={{ padding: "14px 14px 12px" }}>
            <ShareLines lines={payload.lines} />
            <div
              className="mt-3 flex items-center gap-1.5 truncate"
              style={{ fontFamily: "var(--font-ui)", fontSize: 11, color: "var(--color-mute)" }}
            >
              <Link2 size={12} aria-hidden className="shrink-0" />
              {url.replace(/^https?:\/\//, "")}
            </div>
          </div>
        </div>

        {canNativeShare ? (
          <button
            type="button"
            onClick={nativeShare}
            className="btn btn-primary mt-5 w-full gap-2"
            style={{ height: 48 }}
          >
            {sent === "shared" ? <Check size={18} /> : <Share size={17} />}
            {sent === "shared" ? "Shared" : "Share"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => copy("copied")}
            className="btn btn-primary mt-5 w-full gap-2"
            style={{ height: 48 }}
          >
            {sent === "copied" ? <Check size={18} /> : <Copy size={17} />}
            {sent === "copied" ? "Copied. Paste it anywhere" : "Copy result"}
          </button>
        )}

        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
          <a href={`sms:?&body=${encoded}`} className="btn btn-outline gap-1.5" style={{ height: 44 }}>
            <MessageCircle size={16} /> Text
          </a>
          <a
            href={`mailto:?subject=${encodeURIComponent(payload.emailSubject)}&body=${encoded}`}
            className="btn btn-outline gap-1.5"
            style={{ height: 44 }}
          >
            <Mail size={16} /> Email
          </a>
          {canNativeShare ? (
            <button type="button" onClick={() => copy("copied")} className="btn btn-outline gap-1.5" style={{ height: 44 }}>
              {sent === "copied" ? <Check size={16} /> : <Copy size={16} />}
              {sent === "copied" ? "Copied" : "Copy"}
            </button>
          ) : (
            <button type="button" onClick={() => copy("link")} className="btn btn-outline gap-1.5" style={{ height: 44 }}>
              {sent === "link" ? <Check size={16} /> : <Link2 size={16} />}
              {sent === "link" ? "Copied" : "Link"}
            </button>
          )}
        </div>

        <p
          className="mt-3 text-center"
          style={{ fontFamily: "var(--font-text)", fontSize: 13, color: "var(--color-ink-2)" }}
        >
          {payload.footnote}
        </p>
      </div>
    </div>
  );
}

/**
 * The game's share lines. Rows that are all tiles (an emoji grid) land a tile
 * at a time; text rows fade in whole.
 */
function ShareLines({ lines }: { lines: string[] }) {
  const rows = useMemo(() => staggered(lines), [lines]);
  return (
    <div className="space-y-1.5">
      {rows.map((row, i) =>
        row.kind === "text" ? (
          <div
            key={i}
            className="anim-fade"
            style={{
              animationDelay: `${row.delay}ms`,
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            {row.line}
          </div>
        ) : (
          <div key={i} style={{ fontSize: 22, letterSpacing: 2, lineHeight: 1.2 }} aria-label={row.line}>
            {row.tiles.map(([glyph, delay], j) => (
              <span key={j} className="anim-pop" style={{ animationDelay: `${delay}ms` }} aria-hidden>
                {glyph}
              </span>
            ))}
          </div>
        ),
      )}
    </div>
  );
}

type Row =
  | { kind: "text"; line: string; delay: number }
  | { kind: "tiles"; line: string; tiles: Array<[glyph: string, delay: number]> };

/** Each line, or each tile of a tile row, starts a beat after the last. */
function staggered(lines: string[]): Row[] {
  let delay = 0;
  return lines.map((line) => {
    const glyphs = graphemes(line);
    if (!isTileGlyphs(glyphs)) {
      const row: Row = { kind: "text", line, delay };
      delay += 120;
      return row;
    }
    return {
      kind: "tiles",
      line,
      tiles: glyphs.map((g) => {
        const tile: [string, number] = [g, delay];
        delay += 60;
        return tile;
      }),
    };
  });
}

/** A row of emoji tiles — an emoji grid line, not a stat line. */
function isTileRow(line: string): boolean {
  return isTileGlyphs(graphemes(line));
}

function isTileGlyphs(glyphs: string[]): boolean {
  return glyphs.length > 1 && glyphs.every((g) => /\p{Extended_Pictographic}/u.test(g));
}

function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}
