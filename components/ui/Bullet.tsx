/**
 * The separator in every meta line — "4 min • Streak 12". The bullet itself is
 * Deseret Yellow; it is one of the few places the accent appears at body size.
 */
export default function Bullet({ tone = "accent" }: { tone?: "accent" | "mute" }) {
  return (
    <span
      aria-hidden
      style={{
        color: tone === "accent" ? "var(--color-accent)" : "var(--color-faint)",
        padding: "0 5px",
      }}
    >
      •
    </span>
  );
}
