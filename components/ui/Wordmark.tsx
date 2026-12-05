import Image from "next/image";
import Link from "next/link";

/**
 * The masthead lockup: the real Deseret News wordmark, a hairline, and the word
 * "Games" with a Deseret Yellow period. The SVG is the brand mark and is never
 * typeset, so it renders unoptimized — the optimizer has nothing to gain on a
 * 5KB vector and would need `dangerouslyAllowSVG` to pass it through.
 */

const SIZES = {
  mobile: { logo: 15, gap: 9, hairline: 17, word: 19 },
  desktop: { logo: 22, gap: 13, hairline: 24, word: 26 },
} as const;

export default function Wordmark({
  size = "mobile",
  variant = "primary",
}: {
  size?: keyof typeof SIZES;
  variant?: "primary" | "footer";
}) {
  const s = SIZES[size];

  if (variant === "footer") {
    return (
      <Image
        src="/brand/logo-footer.svg"
        alt="Deseret News"
        width={160}
        height={20}
        unoptimized
        style={{ height: 20, width: "auto" }}
      />
    );
  }

  return (
    <Link href="/" className="flex items-center" style={{ gap: s.gap }} aria-label="Deseret News Games">
      <Image
        src="/brand/logo-primary.svg"
        alt="Deseret News"
        width={200}
        height={s.logo}
        unoptimized
        style={{ height: s.logo, width: "auto" }}
        priority
      />
      <span
        aria-hidden
        style={{ height: s.hairline, width: 1, background: "var(--hair-22)" }}
      />
      <span
        className="display dot"
        style={{ fontSize: s.word, lineHeight: 1, letterSpacing: "-0.01em" }}
      >
        Games
      </span>
    </Link>
  );
}
