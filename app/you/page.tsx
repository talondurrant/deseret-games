import type { Metadata } from "next";
import AppShell from "@/components/chrome/AppShell";
import YouScreen from "@/components/you/YouScreen";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata: Metadata = {
  title: "You",
  description: "Your account, today's progress, and ad settings.",
};

/**
 * "Today" is computed on the server, so a static render would freeze the date
 * at build time. Revalidating every five minutes rolls the page over shortly
 * after midnight, Mountain time.
 */
export const revalidate = 300;

export default function YouPage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <YouScreen today={today} />
    </AppShell>
  );
}
