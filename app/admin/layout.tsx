import type { ReactNode } from "react";
import Link from "next/link";
import Wordmark from "@/components/ui/Wordmark";
import { requireAdmin } from "@/lib/auth/session";

export const metadata = { title: "Admin", robots: { index: false } };

/** Per-request, always: every admin page depends on who is asking. */
export const dynamic = "force-dynamic";

/**
 * The admin's own chrome: no ads, no tab bar, just the lockup and a way back
 * to the site. Pages call `requireAdmin` themselves as well — a layout isn't
 * re-run on client-side navigation, so it can't be the only gate.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const reader = await requireAdmin();

  return (
    <div className="min-h-screen bg-paper">
      <header className="hair-b" style={{ padding: "0 20px" }}>
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="flex items-center gap-4">
            <Wordmark size="mobile" />
            <span className="eyebrow" style={{ color: "var(--color-ink-2)" }}>
              Admin
            </span>
          </div>
          <nav
            className="flex items-center gap-5"
            style={{ fontFamily: "var(--font-ui)", fontSize: 13 }}
          >
            <Link href="/admin" className="hover:underline">
              Puzzles
            </Link>
            <Link href="/" className="hover:underline">
              View site
            </Link>
            <span className="hidden sm:inline" style={{ color: "var(--color-mute)" }}>
              {reader.email}
            </span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1180px] px-5 pt-6 pb-16">{children}</main>
    </div>
  );
}
