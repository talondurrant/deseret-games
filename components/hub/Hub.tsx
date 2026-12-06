"use client";

import HubMobile from "./HubMobile";
import HubDesktop from "./HubDesktop";
import { useHubModel } from "./useHubModel";
import { PageLayout } from "@/components/chrome/AppShell";
import type { PuzzleDate } from "@/lib/games/date";
import type { NewsStory } from "@/lib/news";

/**
 * The hub, at both widths. Both lead with the streak prompt, but the mobile
 * hub follows it with a compact 2-up grid and the desktop hub with a row of
 * illustrated cards — so they are separate trees over one shared model,
 * swapped at the 1024px breakpoint rather than reflowed.
 */
export default function Hub({ today, news }: { today: PuzzleDate; news: NewsStory[] }) {
  const model = useHubModel(today);

  return (
    <PageLayout>
      <div className="lg:hidden">
        <HubMobile today={today} model={model} news={news} />
      </div>
      <div className="hidden lg:block">
        <HubDesktop model={model} news={news} />
      </div>
    </PageLayout>
  );
}
