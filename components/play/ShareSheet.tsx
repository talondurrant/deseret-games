"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail, MessageCircle, Send, X } from "lucide-react";
import { GameMark } from "@/components/ui/GameArt";
import { useReader } from "@/lib/auth/client";
import { getShareName, setShareName } from "@/lib/prefs";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate, type PuzzleDate } from "@/lib/games/date";
import {
  challengePath,
  challengerName,
  encodeChallenge,
  type Challenge,
  type Verdict,
} from "@/lib/games/challenge";
import type { ResultSummary } from "@/lib/games/playStore";
import type { GameConfig } from "@/lib/games/registry";

/**
 * Challenge a friend. The share is a dare with a link in it: the result card,
 * a line that asks the friend to play, and a URL that opens the same puzzle
 * with the sharer's numbers beside the clock. The card previews exactly what
 * gets sent, tiles landing one by one, so sending it feels like something.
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
  rival,
  verdict,
  onClose,
}: {
  config: GameConfig;
  date: PuzzleDate;
  won: boolean;
  elapsedMs: number;
  summary: ResultSummary;
  streak: number;
  /** The challenge this reader answered, if they came from one. */
  rival: Challenge | null;
  verdict: Verdict | null;
  onClose(): void;
}) {
  const { reader } = useReader();
  // Stored name first; else the signed-in reader's first name; else unsigned.
  const [name, setName] = useState(
    () => getShareName() ?? reader?.name.trim().split(/\s+/)[0] ?? "",
  );
  const [sent, setSent] = useState<"copied" | "shared" | null>(null);
  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const url = useMemo(() => {
    const token = encodeChallenge({
      name,
      won,
      elapsedMs,
      versus: summary.versus,
      stats: summary.stats ?? [],
    });
    return `${window.location.origin}${challengePath(config.id, date, token)}`;
  }, [name, won, elapsedMs, summary, config.id, date]);

  const lines = summary.share ?? [];
  const dare = dareLine(won, elapsedMs, rival, verdict);
  const text = [
    `Deseret News ${config.title} · ${formatShortDate(date)}`,
    ...lines,
    `⏱ ${formatShortClock(elapsedMs)}${streak > 1 ? ` · 🔥 ${streak}-day streak` : ""}`,
    "",
    dare,
  ].join("\n");
  const full = `${text}\n${url}`;

  const remember = () => setShareName(name.trim());

  const copy = async () => {
    remember();
    try {
      await navigator.clipboard.writeText(full);
      setSent("copied");
    } catch {
      // Clipboard blocked: leave it; the reader can still use the other buttons.
    }
  };

  const nativeShare = async () => {
    remember();
    try {
      await navigator.share({ title: `${config.title}: ${dare}`, text, url });
      setSent("shared");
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
        aria-label="Challenge a friend"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="eyebrow">{rival ? "Send it back" : "Challenge a friend"}</div>
            <h2 className="display dot" style={{ marginTop: 6, fontSize: 26, lineHeight: 1.05 }}>
              {rival && verdict?.outcome === "win" ? "Rub it in" : "Think they can do better?"}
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

        {/* What they'll get. */}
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
                {formatShortDate(date)} · {name.trim() || "A friend"}
              </div>
            </div>
            <div className="display" style={{ fontSize: 22 }}>
              {formatShortClock(elapsedMs)}
            </div>
          </div>
          <div style={{ padding: "14px 14px 12px" }}>
            <ShareLines lines={lines} />
            <p className="display" style={{ marginTop: 10, fontSize: 17, lineHeight: 1.25 }}>
              {dare}
            </p>
            <div
              className="truncate"
              style={{
                marginTop: 6,
                fontFamily: "var(--font-ui)",
                fontSize: 11,
                color: "var(--color-mute)",
              }}
            >
              {url.replace(/^https?:\/\//, "")}
            </div>
          </div>
        </div>

        <label className="mt-4 block">
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 10,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
            }}
          >
            Sign it as
          </span>
          <input
            className="input mt-1.5 w-full"
            value={name}
            maxLength={24}
            placeholder="A friend"
            onChange={(e) => setName(e.target.value)}
            onBlur={remember}
          />
        </label>

        {canNativeShare ? (
          <button
            type="button"
            onClick={nativeShare}
            className="btn btn-primary mt-4 w-full gap-2"
            style={{ height: 48 }}
          >
            {sent === "shared" ? <Check size={18} /> : <Send size={17} />}
            {sent === "shared" ? "Challenge sent" : "Send challenge"}
          </button>
        ) : (
          <button
            type="button"
            onClick={copy}
            className="btn btn-primary mt-4 w-full gap-2"
            style={{ height: 48 }}
          >
            {sent === "copied" ? <Check size={18} /> : <Copy size={17} />}
            {sent === "copied" ? "Copied. Paste it to a friend" : "Copy challenge"}
          </button>
        )}

        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
          <a href={`sms:?&body=${encoded}`} onClick={remember} className="btn btn-outline gap-1.5" style={{ height: 44 }}>
            <MessageCircle size={16} /> Text
          </a>
          <a
            href={`mailto:?subject=${encodeURIComponent(`${config.title}: ${dare}`)}&body=${encoded}`}
            onClick={remember}
            className="btn btn-outline gap-1.5"
            style={{ height: 44 }}
          >
            <Mail size={16} /> Email
          </a>
          <button type="button" onClick={copy} className="btn btn-outline gap-1.5" style={{ height: 44 }}>
            {sent === "copied" ? <Check size={16} /> : <Copy size={16} />}
            {sent === "copied" ? "Copied" : "Copy"}
          </button>
        </div>

        {sent && (
          <p
            className="anim-fade mt-3 text-center"
            style={{ fontFamily: "var(--font-text)", fontSize: 13, color: "var(--color-ink-2)" }}
          >
            Their link opens this exact puzzle with your time to beat.
          </p>
        )}
      </div>
    </div>
  );
}

/** The ask at the bottom of the share: what the friend is being dared to do. */
function dareLine(
  won: boolean,
  elapsedMs: number,
  rival: Challenge | null,
  verdict: Verdict | null,
): string {
  if (rival && verdict) {
    const them = challengerName(rival);
    if (verdict.outcome === "win") return `Beat ${them}${verdict.margin ? ` ${verdict.margin}` : ""}. Who's next? 👇`;
    if (verdict.outcome === "lose") return `${them} got me this time. Can you beat us both? 👇`;
    return `Dead heat with ${them}. Break the tie? 👇`;
  }
  return won ? `Can you beat ${formatShortClock(elapsedMs)}? 👇` : "This one beat me. Can you crack it? 👇";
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
