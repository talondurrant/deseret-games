"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HelpCircle, User } from "lucide-react";
import Wordmark from "@/components/ui/Wordmark";
import { useHelp } from "@/components/providers/AppProviders";
import { formatDatelineLong, type PuzzleDate } from "@/lib/games/date";
import { gameList } from "@/lib/games/registry";
import { SITE_SECTIONS } from "@/lib/games/seed";
import { initialsOf, useReader } from "@/lib/auth/client";

/**
 * The masthead, in both of its forms.
 *
 * Mobile is the compact lockup with a help icon and an avatar. Desktop adds the
 * deseret.com utility strip above it and a section nav below, and switches that
 * nav between site sections (hub, archive, stats) and game names (play view) —
 * which is what the `2c` and `1b` mocks do respectively.
 */

export type NavVariant = "sections" | "games";

const SECTION_LINKS = [
  { label: "Today", href: "/" },
  { label: "Archive", href: "/archive" },
  { label: "Stats", href: "/stats" },
  { label: "You", href: "/you" },
];

export default function Masthead({
  today,
  nav = "sections",
  helpGameId,
  showMobile = true,
}: {
  today: PuzzleDate;
  nav?: NavVariant;
  helpGameId?: string;
  /** The play view replaces the mobile masthead with its own nav bar. */
  showMobile?: boolean;
}) {
  const pathname = usePathname();
  const { openHelp } = useHelp();

  const links =
    nav === "games"
      ? [
          ...gameList().map((g) => ({ label: g.shortTitle, href: `/games/${g.id}` })),
          { label: "Archive", href: "/archive" },
        ]
      : SECTION_LINKS;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header>
      {/* --- Mobile ------------------------------------------------------- */}
      <div
        className={`hair-b items-center justify-between bg-paper lg:hidden ${
          showMobile ? "flex" : "hidden"
        }`}
        style={{ padding: "10px 20px" }}
      >
        <Wordmark size="mobile" />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => openHelp(helpGameId)}
            aria-label="How to play"
            className="text-ink transition-colors hover:text-true"
          >
            <HelpCircle size={19} strokeWidth={1.7} />
          </button>
          <AccountBadge />
        </div>
      </div>

      {/* --- Desktop ------------------------------------------------------ */}
      <div className="hidden lg:block">
        <div className="bg-ink" style={{ padding: "8px 28px" }}>
          <div className="mx-auto flex max-w-[1280px] items-center justify-between">
            <div
              style={{
                fontFamily: "var(--font-ui)",
                fontWeight: 400,
                fontSize: 11.5,
                color: "rgba(255,255,255,.75)",
              }}
            >
              {formatDatelineLong(today)}
              <span style={{ color: "var(--color-accent)", padding: "0 6px" }}>•</span>
              deseret.com
            </div>
            <nav className="flex items-center gap-5">
              {SITE_SECTIONS.map((section) => {
                const current = section.href === "/";
                return (
                  <Link
                    key={section.label}
                    href={section.href}
                    style={{
                      fontFamily: "var(--font-ui)",
                      fontSize: 11.5,
                      color: current ? "#fff" : "rgba(255,255,255,.75)",
                      fontWeight: current ? 600 : 400,
                    }}
                  >
                    {section.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="hair-b bg-paper" style={{ padding: "0 28px" }}>
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 py-4">
            <Wordmark size="desktop" />
            <nav className="flex flex-1 items-center justify-end gap-7">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontWeight: 600,
                    fontSize: 12,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--color-ink)",
                    paddingBottom: 3,
                    borderBottom: isActive(link.href)
                      ? "2px solid var(--color-accent)"
                      : "2px solid transparent",
                  }}
                >
                  {link.label}
                </Link>
              ))}
              <AccountLink />
              <button
                type="button"
                className="btn btn-primary"
                style={{
                  height: 38,
                  padding: "0 18px",
                  fontSize: 12,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Subscribe
              </button>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Mobile: initials when signed in, a person icon for guests. Both lead to the
 * You tab, which carries the sign-in prompt for guests.
 */
function AccountBadge() {
  const { reader } = useReader();
  return (
    <Link
      href="/you"
      aria-label={reader ? `Signed in as ${reader.name}` : "You"}
      className="flex items-center justify-center"
      style={{
        width: 30,
        height: 30,
        border: "1px solid var(--hair-22)",
        fontFamily: "var(--font-ui)",
        fontWeight: 600,
        fontSize: 11,
        color: "var(--color-ink)",
      }}
    >
      {reader ? initialsOf(reader) : <User size={16} strokeWidth={1.7} />}
    </Link>
  );
}

/** Desktop: "Sign in" for guests; initials linking to You once signed in. */
function AccountLink() {
  const pathname = usePathname();
  const { reader, pending } = useReader();
  // Hold the slot while the session loads so the nav doesn't jump.
  if (pending) return <span style={{ width: 30 }} aria-hidden />;
  if (reader) {
    return (
      <Link
        href="/you"
        aria-label={`Signed in as ${reader.name}`}
        className="flex items-center justify-center"
        style={{
          width: 30,
          height: 30,
          border: "1px solid var(--hair-22)",
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 11,
          color: "var(--color-ink)",
        }}
      >
        {initialsOf(reader)}
      </Link>
    );
  }
  const next = pathname && pathname !== "/" && !pathname.startsWith("/sign-") ? pathname : null;
  return (
    <Link
      href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}
      style={{
        fontFamily: "var(--font-ui)",
        fontWeight: 600,
        fontSize: 12,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: "var(--color-ink)",
        paddingBottom: 3,
        borderBottom: "2px solid transparent",
      }}
    >
      Sign in
    </Link>
  );
}
