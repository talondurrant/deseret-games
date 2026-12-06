import type { Metadata } from "next";
import { GAMES } from "@/lib/games/registry";
import PuzzlePage from "@/components/play/PuzzlePage";
import { challengerName, decodeChallenge } from "@/lib/games/challenge";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate } from "@/lib/games/date";

/**
 * A friend's challenge: the dated puzzle with the sharer's result attached.
 * The link is what lands in a group chat, so its unfurl does the asking —
 * "Can you beat 3:08?" — and the page opens straight onto the puzzle with
 * the number to beat beside the clock. A bad token still opens the puzzle.
 */

export const revalidate = 300;

type Params = Promise<{ game: string; date: string; token: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { game, date, token } = await params;
  const config = GAMES[game];
  if (!config) return {};
  const challenge = decodeChallenge(token);
  const title = challenge?.won
    ? `Can you beat ${formatShortClock(challenge.elapsedMs)}? — ${config.title}`
    : `${config.title} — ${date}`;
  const description = challenge
    ? `${challengerName(challenge)} ${challenge.won ? "solved" : "took on"} the ${formatShortDate(date)} ${config.title}. Your turn.`
    : config.rule;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: `/games/${game}/${date}` },
    // One page per shared result: nothing here for search to index.
    robots: { index: false },
  };
}

export default async function ChallengePage({ params }: { params: Params }) {
  const { game, date, token } = await params;
  return <PuzzlePage game={game} date={date} challenge={decodeChallenge(token)} />;
}
