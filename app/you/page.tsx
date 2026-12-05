import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import YouScreen from "@/components/you/YouScreen";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata: Metadata = {
  title: "You",
  description: "Your account, today's progress, and ad settings.",
};

export default function YouPage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <YouScreen today={today} />
    </AppShell>
  );
}
