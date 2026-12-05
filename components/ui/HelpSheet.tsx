"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { GameConfig } from "@/lib/games/registry";

/**
 * How to play. A bottom sheet on mobile, a centered modal with `--shadow-3` on
 * desktop — one component, because it is the same content in both places.
 */
export default function HelpSheet({
  config,
  onClose,
}: {
  config: GameConfig;
  onClose(): void;
}) {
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
        className="anim-sheet w-full bg-paper sm:w-[420px]"
        style={{ boxShadow: "var(--shadow-3)", padding: "22px 20px 26px" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`How to play ${config.title}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="eyebrow">How to play</div>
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

        <p className="deck" style={{ marginTop: 14, fontSize: 15 }}>
          {config.rule}
        </p>

        <ul className="mt-5" style={{ borderTop: "2px solid var(--color-ink)" }}>
          {[
            [
              "Submit",
              `Validates your entry — eight of them fill all ${config.progress.total} ${config.progress.unit}.`,
            ],
            ["Shuffle", "Re-orders the set without scoring."],
            ["Keyboard", "Type to enter, Return to submit, Space to shuffle."],
            ["Your time", "Pauses whenever you leave the tab."],
          ].map(([label, copy]) => (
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
      </div>
    </div>
  );
}
