"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, Calendar, LayoutGrid, User } from "lucide-react";

/**
 * The mobile tab bar. Four equal columns, sticky to the bottom, and the active
 * cell is marked by a 2px black rule along its top edge rather than a pill or a
 * fill — the same emphatic rule used under section headers.
 *
 * Cells come to ~60px including the safe-area pad, which clears the 44pt
 * minimum target.
 */

const TABS = [
  { label: "Games", href: "/", Icon: LayoutGrid },
  { label: "Archive", href: "/archive", Icon: Calendar },
  { label: "Stats", href: "/stats", Icon: BarChart2 },
  { label: "You", href: "/you", Icon: User },
];

export default function TabBar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/games") : pathname.startsWith(href);

  return (
    <nav
      className="sticky bottom-0 z-30 grid grid-cols-4 bg-paper lg:hidden"
      style={{
        borderTop: "1px solid var(--hair-14)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
      aria-label="Sections"
    >
      {TABS.map(({ label, href, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex flex-col items-center justify-start gap-1.5"
            style={{
              padding: "11px 0 16px",
              borderTop: active ? "2px solid var(--color-ink)" : "2px solid transparent",
              marginTop: -1,
              color: active ? "var(--color-ink)" : "var(--color-mute)",
            }}
          >
            <Icon size={19} strokeWidth={1.7} />
            <span
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: 10,
                fontWeight: active ? 600 : 400,
              }}
            >
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
