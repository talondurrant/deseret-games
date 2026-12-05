import { SUBSCRIBE_URL } from "@/lib/site";

/**
 * The subscribe ask. Heads the rail on every desktop page and closes the
 * mobile column, so the offer is in the same place wherever a reader is.
 */
export default function SubscribePrompt() {
  return (
    <div className="bg-ink" style={{ padding: "18px 18px 20px", color: "var(--color-paper)" }}>
      <div
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 10,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: "var(--color-accent)",
        }}
      >
        Deseret News
      </div>
      <p
        className="display"
        style={{ marginTop: 8, fontSize: 21, lineHeight: 1.15, color: "var(--color-paper)" }}
      >
        Every puzzle, every day, no ads.
      </p>
      <p
        style={{
          marginTop: 8,
          fontFamily: "var(--font-text)",
          fontSize: 14,
          lineHeight: 1.45,
          color: "rgba(255,255,255,.75)",
        }}
      >
        Subscribers get the full archive and an ad-free game page.
      </p>
      <a
        href={SUBSCRIBE_URL}
        className="btn btn-accent mt-4 w-full"
        style={{ height: 44 }}
      >
        Subscribe
      </a>
    </div>
  );
}
