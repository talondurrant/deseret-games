"use client";

import HubMobile from "./HubMobile";
import HubDesktop from "./HubDesktop";
import { useHubModel } from "./useHubModel";
import { PageLayout } from "@/components/chrome/AppShell";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The hub, at both widths. The two compositions genuinely differ — the mobile
 * hub leads with a hero article card and a 2-up grid, the desktop hub with a
 * cover card and a list — so they are separate trees over one shared model,
 * swapped at the 1024px breakpoint rather than reflowed.
 */
export default function Hub({ today }: { today: PuzzleDate }) {
  const model = useHubModel(today);

  return (
    <PageLayout>
      <div className="lg:hidden">
        <HubMobile today={today} model={model} />
      </div>
      <div className="hidden lg:block">
        <HubDesktop today={today} model={model} />
      </div>
    </PageLayout>
  );
}
