import { notFound } from "next/navigation";
import AppShell from "@/components/chrome/AppShell";
import GameRuntime from "@/components/play/GameRuntime";
import { currentPuzzleDate, isPuzzleDate, msUntilNextDrop } from "@/lib/games/date";
import { GAMES } from "@/lib/games/registry";
import { fetchPuzzle } from "@/lib/games/puzzles";
import { latestNews } from "@/lib/news";

/**
 * Canonical URL for every puzzle is dated: /games/beehive/2026-08-25
 * /games/beehive re-renders this same view with today's date so the
 * undated URL stays shareable and stable for SEO.
 */

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string; date: string }>;
}) {
  const { game, date } = await params;
  const config = GAMES[game];
  if (!config) return {};
  return {
    title: `${config.title} — ${date}`,
    // The archive is the SEO surface; today's page shouldn't compete with it.
    alternates: { canonical: `/games/${game}/${date}` },
  };
}

export default async function PuzzlePage({
  params,
}: {
  params: Promise<{ game: string; date: string }>;
}) {
  const { game, date } = await params;

  const config = GAMES[game];
  if (!config || !isPuzzleDate(date)) notFound();

  // Guard against readers guessing tomorrow's URL.
  const today = currentPuzzleDate();
  if (date > today) notFound();

  const puzzle = await fetchPuzzle(game, date);
  if (!puzzle) notFound();
  // For the results card; cached for 15 minutes.
  const news = await latestNews(4);

  return (
    <AppShell
      today={today}
      showTabBar={false}
      mobileMasthead={false}
      helpGameId={game}
    >
      <GameRuntime
        gameId={game}
        date={date}
        today={today}
        puzzle={puzzle}
        news={news}
        isToday={date === today}
        msUntilNextDrop={date === today ? msUntilNextDrop() : null}
      />
    </AppShell>
  );
}
