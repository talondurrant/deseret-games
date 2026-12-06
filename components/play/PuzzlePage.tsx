import { notFound } from "next/navigation";
import AppShell from "@/components/chrome/AppShell";
import GameRuntime from "@/components/play/GameRuntime";
import { currentPuzzleDate, isPuzzleDate, msUntilNextDrop } from "@/lib/games/date";
import { GAMES } from "@/lib/games/registry";
import { fetchPuzzle } from "@/lib/games/puzzles";
import { latestNews } from "@/lib/news";
import type { Challenge } from "@/lib/games/challenge";

/**
 * A dated puzzle, server side. Shared by the canonical dated URL and the
 * challenge URL a friend's share opens, which is the same page with the
 * sharer's result riding along.
 */
export default async function PuzzlePage({
  game,
  date,
  challenge,
}: {
  game: string;
  date: string;
  challenge?: Challenge | null;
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
        challenge={challenge ?? null}
      />
    </AppShell>
  );
}
