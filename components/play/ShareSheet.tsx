"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Link2, Mail, MessageCircle, Share, X } from "lucide-react";
import { GameMark } from "@/components/ui/GameArt";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";
import type { ResultSummary } from "@/lib/games/playStore";
import type { GameConfig } from "@/lib/games/registry";

/**
 * Share a result. What goes out is a spoiler-free recap — the game's emoji
 * lines, the time and streak — and a link to that day's puzzle, which unfurls
 * over the game's cover art. The card previews exactly what gets sent, tiles
 * landing one by one, so sending it feels like something.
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
  onClose,
}: {
  config: GameConfig;
  date: PuzzleDate;
  won: boolean;
  elapsedMs: number;
  summary: ResultSummary;
  streak: number;
  onClose(): void;
}) {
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

  // The dated puzzle, so whoever opens it later plays the same one.
  const url = `${window.location.origin}/games/${config.id}/${date}`;
  const lines = summary.share ?? [];
  const tally = [
    won ? `⏱ ${formatShortClock(elapsedMs)}` : "😵 Stumped me",
    streak > 1 ? `🔥 ${streak}-day streak` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const text = [`Deseret News ${config.title} · ${formatShortDate(date)}`, ...lines, tally].join("\n");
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
      await navigator.share({ title: `${config.title} · ${formatShortDate(date)}`, text, url });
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
              {won ? "Show it off" : "Misery loves company"}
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

        {/* Exactly what gets sent. */}
        <div
          className="mt-4"
          style={{ border: "2px solid var(--color-ink)", boxShadow: "4px 4px 0 var(--color-accent)" }}
        >
          <div className="hair-b flex items-center gap-3 bg-tint" style={{ padding: "10px 14px" }}>
            <GameMark gameId={config.id} size={32} />
            <div className="min-w-0 flex-1">
              <div className="display" style={{ fontSize: 16, lineHeight: 1.1 }}>
                {config.title}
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
                Deseret News · {formatShortDate(date)}
              </div>
            </div>
            <div className="display" style={{ fontSize: 22 }}>
              {won ? formatShortClock(elapsedMs) : "—"}
            </div>
          </div>
          <div style={{ padding: "14px 14px 12px" }}>
            <ShareLines lines={[...lines, tally]} />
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
            href={`mailto:?subject=${encodeURIComponent(`My ${config.title} · ${formatShortDate(date)}`)}&body=${encoded}`}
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
          No spoilers: the link opens this puzzle fresh.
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
    const tiles = glyphs.length > 1 && glyphs.every((g) => /\p{Extended_Pictographic}/u.test(g));
    if (!tiles) {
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

function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}
