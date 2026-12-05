import { notFound } from "next/navigation";
import AppShell from "@/components/chrome/AppShell";
import GameRuntime from "@/components/play/GameRuntime";
import { currentPuzzleDate, msUntilNextDrop } from "@/lib/games/date";
import { GAMES } from "@/lib/games/registry";
import { fetchPuzzle } from "@/lib/games/puzzles";

/**
 * The undated URL. It renders today's puzzle through the same runtime rather
 * than redirecting, so /games/beehive stays a stable, shareable entry point
 * while the dated URL remains canonical.
 */

export const revalidate = 3600;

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

  return (
    <AppShell
      today={today}
      nav="games"
      showTabBar={false}
      mobileMasthead={false}
      helpGameId={game}
    >
      <GameRuntime
        gameId={game}
        date={today}
        today={today}
        puzzle={puzzle}
        isToday
        msUntilNextDrop={msUntilNextDrop()}
      />
    </AppShell>
  );
}
