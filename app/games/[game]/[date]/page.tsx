import { GAMES } from "@/lib/games/registry";
import PuzzlePage from "@/components/play/PuzzlePage";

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

export default async function DatedPuzzlePage({
  params,
}: {
  params: Promise<{ game: string; date: string }>;
}) {
  const { game, date } = await params;
  return <PuzzlePage game={game} date={date} />;
}
