import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import ArchiveScreen from "@/components/archive/ArchiveScreen";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata: Metadata = {
  title: "Archive",
  description: "Every Deseret News puzzle, by month.",
};

export default function ArchivePage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <ArchiveScreen today={today} />
    </AppShell>
  );
}
