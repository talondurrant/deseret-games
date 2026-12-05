import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import ArchiveScreen from "@/components/archive/ArchiveScreen";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata: Metadata = {
  title: "Archive",
  description: "Every Deseret News puzzle, by month.",
};

/**
 * "Today" is computed on the server, so a static render would freeze the date
 * at build time. Revalidating every five minutes rolls the page over shortly
 * after midnight, Mountain time.
 */
export const revalidate = 300;

export default function ArchivePage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <ArchiveScreen today={today} />
    </AppShell>
  );
}
