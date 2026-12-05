import type { ReactNode } from "react";

/**
 * A section header: sentence-case display type closed by a yellow period, an
 * optional right-hand meta line, and the emphatic 2px rule underneath.
 */
export default function SectionHead({
  title,
  meta,
  size = "mobile",
  className = "",
}: {
  title: string;
  meta?: ReactNode;
  size?: "mobile" | "desktop";
  className?: string;
}) {
  const desktop = size === "desktop";

  return (
    <div className={`rule-strong flex items-end justify-between gap-4 pb-2 ${className}`}>
      <h1
        className="display dot"
        style={{
          fontSize: desktop ? 34 : 30,
          lineHeight: 1.05,
          letterSpacing: desktop ? "-0.02em" : "-0.015em",
        }}
      >
        {title}
      </h1>
      {meta && (
        <div
          className="shrink-0 pb-1 text-ink-2"
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          {meta}
        </div>
      )}
    </div>
  );
}
