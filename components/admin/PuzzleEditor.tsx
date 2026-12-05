"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deletePuzzle, previewPuzzle, savePuzzle } from "@/app/admin/actions";
import { EDITORS } from "@/games/editors";
import { GAMES, MODULES } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";
import PreviewBoard from "./PreviewBoard";

type Status = "draft" | "published" | null;

/**
 * Authoring one puzzle. The payload is edited as JSON unless the game ships its
 * own editor; either way the preview runs it through the game's `parsePuzzle`
 * and plays it on the real board before anything reaches readers.
 */
export default function PuzzleEditor({
  gameId,
  date,
  today,
  initialStatus,
  initialPayload,
}: {
  gameId: string;
  date: PuzzleDate;
  today: PuzzleDate;
  initialStatus: Status;
  initialPayload: string;
}) {
  const router = useRouter();
  const config = GAMES[gameId];
  const Editor = MODULES[gameId].editor ? EDITORS[MODULES[gameId].editor!] : undefined;

  const [status, setStatus] = useState<Status>(initialStatus);
  const [text, setText] = useState(initialPayload);
  const [saved, setSaved] = useState(initialPayload);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [preview, setPreview] = useState<{ puzzle: unknown; key: number } | null>(null);
  const [pending, startTransition] = useTransition();

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(text) as unknown };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [text]);

  const dirty = text !== saved;
  const live = status === "published" && date <= today;

  const run = (label: string, fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      setMessage(null);
      const result = await fn();
      if (!result.ok) {
        setMessage({ tone: "error", text: result.error ?? "Something went wrong" });
        return;
      }
      after?.();
      setMessage({ tone: "ok", text: label });
      router.refresh();
    });

  const save = (next: "draft" | "published", label: string) =>
    run(label, () => savePuzzle({ gameId, date, payload: text, status: next }), () => {
      setStatus(next);
      setSaved(text);
    });

  const runPreview = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await previewPuzzle({ gameId, date, payload: text });
      if (!result.ok) {
        setPreview(null);
        setMessage({ tone: "error", text: result.error });
        return;
      }
      setPreview({ puzzle: result.puzzle, key: Date.now() });
    });

  const remove = () => {
    if (!window.confirm(`Delete the ${config.title} puzzle for ${date}?`)) return;
    run("Deleted", () => deletePuzzle({ gameId, date }), () => {
      setStatus(null);
      setPreview(null);
    });
  };

  const statusLabel =
    status === "published"
      ? live
        ? "Published — live for readers"
        : "Scheduled — goes live at midnight on the day"
      : status === "draft"
        ? "Draft — readers can't see it"
        : "Not saved yet";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,520px)]">
      <section>
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-3"
          style={{ fontFamily: "var(--font-ui)", fontSize: 13 }}
        >
          <span style={{ fontWeight: 600 }}>{statusLabel}</span>
          {live && (
            <Link href={`/games/${gameId}/${date}`} className="link-meta" target="_blank">
              Open reader view ↗
            </Link>
          )}
        </div>

        {Editor && parsed.ok ? (
          <Editor
            config={config}
            value={parsed.value}
            onChange={(value) => setText(JSON.stringify(value, null, 2))}
          />
        ) : (
          <>
            <label
              htmlFor="payload"
              className="block pb-1.5"
              style={{
                fontFamily: "var(--font-ui)",
                fontWeight: 600,
                fontSize: 10.5,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-ink-2)",
              }}
            >
              Puzzle JSON
            </label>
            <textarea
              id="payload"
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              className="w-full"
              style={{
                minHeight: 320,
                padding: 12,
                border: `1px solid ${parsed.ok ? "var(--hair-22)" : "var(--color-true)"}`,
                borderRadius: 4,
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 13,
                lineHeight: 1.5,
              }}
            />
            <div
              style={{
                marginTop: 4,
                fontFamily: "var(--font-ui)",
                fontSize: 12,
                color: parsed.ok ? "var(--color-mute)" : "var(--color-true)",
              }}
            >
              {parsed.ok ? (dirty ? "Unsaved changes" : "Saved") : `Invalid JSON: ${parsed.error}`}
            </div>
          </>
        )}

        {message && (
          <p
            role="status"
            className="mt-4"
            style={{
              padding: "10px 12px",
              background: message.tone === "error" ? "#fdecea" : "var(--color-tint)",
              fontFamily: "var(--font-ui)",
              fontSize: 13,
              color: message.tone === "error" ? "var(--color-true)" : "var(--color-ink)",
            }}
          >
            {message.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2.5">
          {status === "published" ? (
            <>
              <button
                type="button"
                disabled={pending || !parsed.ok || !dirty}
                onClick={() => save("published", "Changes published")}
                className="btn btn-primary"
                style={{ height: 44, padding: "0 20px", opacity: pending || !dirty ? 0.5 : 1 }}
              >
                Publish changes
              </button>
              <button
                type="button"
                disabled={pending || !parsed.ok}
                onClick={() => save("draft", "Unpublished — saved as a draft")}
                className="btn btn-outline"
                style={{ height: 44, padding: "0 20px" }}
              >
                Unpublish
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={pending || !parsed.ok}
                onClick={() => save("published", date > today ? "Scheduled" : "Published")}
                className="btn btn-primary"
                style={{ height: 44, padding: "0 20px", opacity: pending ? 0.5 : 1 }}
              >
                {date > today ? "Schedule" : "Publish"}
              </button>
              <button
                type="button"
                disabled={pending || !parsed.ok}
                onClick={() => save("draft", "Draft saved")}
                className="btn btn-outline"
                style={{ height: 44, padding: "0 20px" }}
              >
                Save draft
              </button>
            </>
          )}
          <button
            type="button"
            disabled={pending || !parsed.ok}
            onClick={runPreview}
            className="btn btn-outline"
            style={{ height: 44, padding: "0 20px" }}
          >
            Preview
          </button>
          {status && (
            <button
              type="button"
              disabled={pending}
              onClick={remove}
              className="link-meta ml-auto"
              style={{ color: "var(--color-true)" }}
            >
              Delete
            </button>
          )}
        </div>
      </section>

      <section>
        <div className="strap hair-b mb-3 pb-2">Preview</div>
        {preview ? (
          <PreviewBoard
            key={preview.key}
            gameId={gameId}
            date={date}
            puzzle={preview.puzzle}
            onReset={() => setPreview({ ...preview, key: Date.now() })}
          />
        ) : (
          <p className="deck" style={{ fontSize: 14 }}>
            Preview checks the puzzle with the game&rsquo;s own rules and plays it on the real
            board. Nothing you do here is saved.
          </p>
        )}
      </section>
    </div>
  );
}
