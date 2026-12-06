"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { FEATURED_GAME_ID, GAMES, MODULES } from "@/lib/games/registry";
import { HOWTOS } from "@/games/howto";
import { markSeenHowTo } from "@/lib/prefs";
import { GameMark } from "./GameArt";

/**
 * `rules` is the full sheet, opened on request. `intro` is the first-time
 * version, shown once when a reader opens a game they've never played: just
 * the demo and a way into the puzzle, with the full rules a tap away.
 */
export type HelpMode = "intro" | "rules";

/**
 * How to play. A bottom sheet on mobile, a centered modal with `--shadow-3` on
 * desktop — one component, because it is the same content in both places.
 * Both modes lead with the game's animated demo: a tiny puzzle solving itself.
 */
export default function HelpSheet({
  gameId,
  mode: initialMode = "rules",
  onClose,
}: {
  gameId: string;
  mode?: HelpMode;
  onClose(): void;
}) {
  const id = GAMES[gameId] ? gameId : FEATURED_GAME_ID;
  const config = GAMES[id];
  const Demo = HOWTOS[id];
  const [mode, setMode] = useState(initialMode);
  const intro = mode === "intro";
  const rows: Array<[string, string]> = [
    ...MODULES[id].help,
    ["Your time", "Pauses whenever you leave the tab."],
  ];

  // However it was opened, the reader has now seen how to play.
  useEffect(() => markSeenHowTo(id), [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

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
        aria-label={`How to play ${config.title}`}
      >
        <div className="flex items-start justify-between gap-4">
          <GameMark gameId={id} size={52} />
          <div className="flex-1">
            <div className="eyebrow">{intro ? "New here? How to play" : "How to play"}</div>
            <h2
              className="display dot"
              style={{ marginTop: 6, fontSize: 26, lineHeight: 1.05 }}
            >
              {config.title}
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

        {!intro && (
          <p className="deck" style={{ marginTop: 14, fontSize: 15 }}>
            {config.rule}
          </p>
        )}

        {Demo && (
          <div style={{ marginTop: 16 }}>
            <Demo />
          </div>
        )}

        {intro ? (
          <>
            {/* Focused so the boards' arrow-key handlers leave it alone. */}
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="btn btn-primary mt-5 w-full"
              style={{ height: 48 }}
            >
              Let&rsquo;s play
            </button>
            <button
              type="button"
              onClick={() => setMode("rules")}
              className="mt-3 w-full text-center text-ink-2 hover:text-true hover:underline"
              style={{ fontFamily: "var(--font-text)", fontSize: 13 }}
            >
              Read all the rules
            </button>
          </>
        ) : (
          <>
            <ul className="mt-5" style={{ borderTop: "2px solid var(--color-ink)" }}>
              {rows.map(([label, copy]) => (
                <li key={label} className="hair-b flex gap-3 py-3">
                  <span
                    className="shrink-0"
                    style={{
                      fontFamily: "var(--font-ui)",
                      fontWeight: 600,
                      fontSize: 10,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      width: 78,
                      paddingTop: 3,
                    }}
                  >
                    {label}
                  </span>
                  <span className="deck" style={{ fontSize: 13.5 }}>
                    {copy}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onClose}
              className="btn btn-primary mt-5 w-full"
              style={{ height: 48 }}
            >
              Got it
            </button>
          </>
        )}
      </div>
    </div>
  );
}
