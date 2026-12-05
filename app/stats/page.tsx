import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import StatsScreen from "@/components/stats/StatsScreen";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata: Metadata = {
  title: "Your record",
  description: "Streaks, solve times, and completion across every Deseret News puzzle.",
};

export default function StatsPage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <StatsScreen today={today} />
    </AppShell>
  );
}
