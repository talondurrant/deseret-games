"use client";

import HubMobile from "./HubMobile";
import HubDesktop from "./HubDesktop";
import { useHubModel } from "./useHubModel";
import { PageLayout } from "@/components/chrome/AppShell";
import DoneForToday from "@/components/news/DoneForToday";
import AdSlot from "@/components/ui/AdSlot";
import type { PuzzleDate } from "@/lib/games/date";
import type { NewsStory } from "@/lib/news";

/**
 * The hub, at both widths. Both lead with the streak prompt, but the mobile
 * hub follows it with a compact 2-up grid and the desktop hub with a row of
 * illustrated cards — so they are separate trees over one shared model,
 * swapped at the 1024px breakpoint rather than reflowed.
 *
 * Once every puzzle is solved, the sign-off and the news sit under the whole
 * page grid — full width, below the rail — rather than inside the hub column.
 * On mobile the page closes on a 300 × 250, after the news when it's showing.
 */
export default function Hub({ today, news }: { today: PuzzleDate; news: NewsStory[] }) {
  const model = useHubModel(today);
  const { all, allSolved, stats } = model;

  return (
    <>
      <PageLayout>
        <div className="lg:hidden">
          <HubMobile today={today} model={model} />
        </div>
        <div className="hidden lg:block">
          <HubDesktop model={model} />
        </div>
      </PageLayout>

      <div className="mx-auto w-full max-w-[520px] px-5 pb-8 lg:hidden">
        {allSolved && (
          <div className="pb-7">
            <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} />
          </div>
        )}
        <AdSlot width={300} height={250} note="end of hub" fullWidth />
      </div>

      {allSolved && (
        <div className="mx-auto hidden w-full max-w-[1280px] px-7 pb-7 lg:block">
          <DoneForToday total={all.length} streak={stats.currentStreak} stories={news} wide />
        </div>
      )}
    </>
  );
}
