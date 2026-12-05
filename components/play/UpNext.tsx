"use client";

import Link from "next/link";
import { useHubModel } from "@/components/hub/useHubModel";
import type { PuzzleDate } from "@/lib/games/date";
import { formatShortClock } from "@/lib/games/format";

/** "Up next today" — the rail card on the desktop play view. */
export default function UpNext({
  today,
  exclude,
}: {
  today: PuzzleDate;
  exclude: string;
}) {
  const { all } = useHubModel(today);
  const rows = all.filter((g) => g.config.id !== exclude).slice(0, 3);

  return (
    <div style={{ border: "1px solid var(--hair-14)", padding: 16 }}>
      <div className="strap hair-b pb-2" style={{ fontSize: 10, letterSpacing: "0.16em" }}>
        Up next today
      </div>
      {rows.map(({ config, status, solveMs }, i) => (
        <Link
          key={config.id}
          href={`/games/${config.id}`}
          className="row-hover flex items-baseline justify-between gap-3 py-3"
          style={{ borderTop: i === 0 ? undefined : "1px solid rgba(0,0,0,.1)" }}
        >
          <span style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
            {config.title}
          </span>
          <span
            className="shrink-0"
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 400,
              fontSize: 12,
              color: "var(--color-ink-2)",
            }}
          >
            {status === "solved" && solveMs !== null
              ? formatShortClock(solveMs)
              : status === "in_progress"
                ? "Resume"
                : "New"}
          </span>
        </Link>
      ))}
    </div>
  );
}
