/**
 * The gray-1 rectangles the handoff leaves deliberately unresolved. Game art
 * now comes from `GameArt`; these remain its fallback for a game without an
 * `art.tsx`, so anything rendered through here still needs a real asset.
 */

export function ArtPlaceholder({
  width,
  height,
  label,
  className = "",
}: {
  width: number;
  height: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1 bg-tint ${className}`}
      style={{
        height,
        borderBottom: "1px solid var(--hair)",
        fontFamily: "var(--font-ui)",
      }}
    >
      {label && (
        <div
          style={{
            fontWeight: 600,
            fontSize: 9.5,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#7a7a7a",
          }}
        >
          {label}
        </div>
      )}
      <div style={{ fontWeight: 400, fontSize: 11, color: "var(--color-faint)" }}>
        {width} × {height}
      </div>
    </div>
  );
}

/** A bare gray-1 block: list-row icons, date squares, photo thumbs. */
export function Swatch({
  size,
  width,
  height,
  children,
  className = "",
}: {
  size?: number;
  width?: number;
  height?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-tint ${className}`}
      style={{
        width: width ?? size,
        height: height ?? size,
        fontFamily: "var(--font-ui)",
        fontWeight: 600,
        fontSize: 11,
        color: "var(--color-ink-2)",
      }}
    >
      {children}
    </div>
  );
}
