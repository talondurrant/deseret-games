import AppShell from "@/components/chrome/AppShell";
import Hub from "@/components/hub/Hub";
import { currentPuzzleDate } from "@/lib/games/date";

/**
 * The games hub. `today` is resolved here, on the server, in newsroom time and
 * passed down — a client component calling it would give a reader in Tokyo a
 * different day's puzzles than a reader in Salt Lake.
 */
export default function HubPage() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <Hub today={today} />
    </AppShell>
  );
}
