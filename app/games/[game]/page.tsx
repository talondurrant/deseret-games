import { notFound } from "next/navigation";
import AppShell from "@/components/chrome/AppShell";
import GameRuntime from "@/components/play/GameRuntime";
import { currentPuzzleDate, msUntilNextDrop } from "@/lib/games/date";
import { GAMES } from "@/lib/games/registry";
import { fetchPuzzle } from "@/lib/games/puzzles";
import { latestNews } from "@/lib/news";

/**
 * The undated URL. It renders today's puzzle through the same runtime rather
 * than redirecting, so /games/beehive stays a stable, shareable entry point
 * while the dated URL remains canonical.
 */

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game } = await params;
  const config = GAMES[game];
  if (!config) return {};
  const today = currentPuzzleDate();
  return {
    title: config.title,
    alternates: { canonical: `/games/${game}/${today}` },
  };
}

export default async function TodaysPuzzlePage({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game } = await params;

  const config = GAMES[game];
  if (!config) notFound();

  const today = currentPuzzleDate();
  const puzzle = await fetchPuzzle(game, today);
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
        date={today}
        today={today}
        puzzle={puzzle}
        news={news}
        isToday
        msUntilNextDrop={msUntilNextDrop()}
      />
    </AppShell>
  );
}
