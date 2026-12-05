import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import StatsScreen from "@/components/stats/StatsScreen";
import { currentPuzzleDate } from "@/lib/games/date";
import { currentReader } from "@/lib/auth/session";
import { leaderboard } from "@/lib/leaderboard";

export const metadata: Metadata = {
  title: "Stats",
  description: "Today's fastest solves, the longest streaks, and who's solved the most.",
};

/** Rendered per request: the boards move with every finished puzzle. */
export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const today = currentPuzzleDate();
  const reader = await currentReader();
  const board = await leaderboard(today, reader?.id ?? null);

  return (
    <AppShell today={today}>
      <StatsScreen today={today} board={board} signedIn={reader !== null} />
    </AppShell>
  );
}
