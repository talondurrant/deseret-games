import { notFound } from "next/navigation";
import AppShell from "@/components/chrome/AppShell";
import GameRuntime from "@/components/play/GameRuntime";
import { currentPuzzleDate, isPuzzleDate, msUntilNextDrop } from "@/lib/games/date";
import { GAMES } from "@/lib/games/registry";
import { fetchPuzzle } from "@/lib/games/puzzles";
import { latestNews } from "@/lib/news";

/**
 * A dated puzzle, server side: the canonical dated URL, and today's puzzle at
 * the undated one.
 */
export default async function PuzzlePage({
  game,
  date,
}: {
  game: string;
  date: string;
}) {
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
    <AppShell today={today} showTabBar={false} mobileMasthead={false} helpGameId={game}>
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
