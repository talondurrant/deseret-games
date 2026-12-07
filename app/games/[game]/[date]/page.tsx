import { GAMES } from "@/lib/games/registry";
import PuzzlePage from "@/components/play/PuzzlePage";
import { formatShortDate, isPuzzleDate } from "@/lib/games/date";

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
  if (!config || !isPuzzleDate(date)) return {};
  // This is the link a shared result carries, so the unfurl names the day.
  const title = `${config.title} · ${formatShortDate(date)}`;
  const description = config.rule;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
    // The archive is the SEO surface; today's page shouldn't compete with it.
    alternates: { canonical: `/games/${game}/${date}` },
  };
}

export default async function DatedPuzzlePage({
  params,
}: {
  params: Promise<{ game: string; date: string }>;
}) {
  const { game, date } = await params;
  return <PuzzlePage game={game} date={date} />;
}
