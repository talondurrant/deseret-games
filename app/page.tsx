import AppShell from "@/components/chrome/AppShell";
import Hub from "@/components/hub/Hub";
import { currentPuzzleDate } from "@/lib/games/date";
import { latestNews } from "@/lib/news";

/**
 * The games hub. `today` is resolved here, on the server, in newsroom time and
 * passed down — a client component calling it would give a reader in Tokyo a
 * different day's puzzles than a reader in Salt Lake.
 */
/**
 * "Today" is computed on the server, so a static render would freeze the date
 * at build time. Revalidating every five minutes rolls the page over shortly
 * after midnight, Mountain time.
 */
export const revalidate = 300;

export default async function HubPage() {
  const today = currentPuzzleDate();
  // Shown once the reader has solved everything; cached for 15 minutes.
  const news = await latestNews(4);

  return (
    <AppShell today={today}>
      <Hub today={today} news={news} />
    </AppShell>
  );
}
