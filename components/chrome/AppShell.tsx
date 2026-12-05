import type { ReactNode } from "react";
import Masthead, { type NavVariant } from "./Masthead";
import TabBar from "./TabBar";
import SiteFooter from "./SiteFooter";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * Chrome for every screen except play, which brings its own nav bar on mobile.
 *
 * Mobile is a single column — the 390pt design column, capped at 520px and
 * centered so it doesn't stretch on a tablet. At ≥1024px the desktop grids take
 * over inside the 1280px editorial max-width.
 */
export default function AppShell({
  today,
  nav = "sections",
  showTabBar = true,
  mobileMasthead = true,
  helpGameId,
  children,
}: {
  today: PuzzleDate;
  nav?: NavVariant;
  showTabBar?: boolean;
  /** Off on the play view, which brings its own mobile nav bar. */
  mobileMasthead?: boolean;
  helpGameId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Masthead
        today={today}
        nav={nav}
        showMobile={mobileMasthead}
        helpGameId={helpGameId}
      />
      <main className="flex-1">{children}</main>
      {showTabBar && <TabBar />}
      <SiteFooter />
    </div>
  );
}

/** The mobile column: 20px gutters, capped so it stays a column on a tablet. */
export function MobileColumn({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[520px] lg:hidden ${className}`}>{children}</div>
  );
}

/** The desktop editorial grid: 1280px max, 28px padding. */
export function DesktopGrid({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto hidden max-w-[1280px] lg:block ${className}`} style={{ padding: 28 }}>
      {children}
    </div>
  );
}
