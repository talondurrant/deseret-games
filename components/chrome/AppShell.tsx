import type { ReactNode } from "react";
import Masthead from "./Masthead";
import TabBar from "./TabBar";
import SiteFooter from "./SiteFooter";
import Rail from "./Rail";
import AdSlot from "@/components/ui/AdSlot";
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
  showTabBar = true,
  mobileMasthead = true,
  helpGameId,
  children,
}: {
  today: PuzzleDate;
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
        showMobile={mobileMasthead}
        helpGameId={helpGameId}
      />
      <TopAd mobile={mobileMasthead} />
      <main className="flex-1">{children}</main>
      {showTabBar && <TabBar />}
      <SiteFooter />
    </div>
  );
}

/**
 * The leaderboard strip under the masthead, on every page. A long, thin unit:
 * 970 × 90 across the desktop grid, a 320 × 50 banner on mobile. The mobile
 * one follows the mobile masthead, so the play view — which swaps the masthead
 * for its own nav bar — keeps the board right under that bar.
 */
function TopAd({ mobile }: { mobile: boolean }) {
  return (
    <>
      <div className="mx-auto hidden w-full max-w-[1280px] px-7 pt-5 lg:block">
        <AdSlot width={970} height={90} note="leaderboard" fullWidth />
      </div>
      {mobile && (
        <div className="mx-auto w-full max-w-[520px] px-5 pt-3 lg:hidden">
          <AdSlot width={320} height={50} note="mobile banner" fullWidth />
        </div>
      )}
    </>
  );
}

/**
 * The one page grid. Every reader-facing screen sits in it, so widths are the
 * same everywhere:
 *
 * - mobile: a single column, capped at 520px and centred (20px gutters are the
 *   content's own `px-5`)
 * - desktop (≥1024px): 1280px max, 28px padding, the content column plus the
 *   300px rail, 28px apart
 *
 * Narrow content (the board, the results card, forms) centres itself inside
 * the column rather than the page growing its own width.
 */
export function PageLayout({ children, rail = true }: { children: ReactNode; rail?: boolean }) {
  return (
    <div
      className={`mx-auto w-full max-w-[1280px] lg:grid lg:items-start lg:gap-7 lg:p-7 ${
        rail ? "lg:grid-cols-[minmax(0,1fr)_300px]" : ""
      }`}
    >
      <div className="mx-auto w-full min-w-0 max-w-[520px] pb-8 lg:max-w-none lg:pb-0">
        {children}
      </div>
      {rail && <Rail />}
    </div>
  );
}
