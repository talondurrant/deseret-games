import Link from "next/link";
import { notFound } from "next/navigation";
import SectionHead from "@/components/ui/SectionHead";
import PuzzleEditor from "@/components/admin/PuzzleEditor";
import { requireAdmin } from "@/lib/auth/session";
import { getPuzzle } from "@/lib/admin/puzzles";
import { currentPuzzleDate, formatShortDate, formatWeekday, isPuzzleDate } from "@/lib/games/date";
import { GAMES, MODULES, editionNumber } from "@/lib/games/registry";

export default async function AdminPuzzlePage({
  params,
}: {
  params: Promise<{ game: string; date: string }>;
}) {
  const { game, date } = await params;
  await requireAdmin(`/admin/${game}/${date}`);
  const config = GAMES[game];
  if (!config || !isPuzzleDate(date)) notFound();

  const row = await getPuzzle(game, date);
  const ctx = { gameId: game, date, edition: editionNumber(config, date) };
  const start = row?.payload ?? MODULES[game].template?.(ctx) ?? {};

  return (
    <>
      <div className="mb-3" style={{ fontFamily: "var(--font-ui)", fontSize: 13 }}>
        <Link href={`/admin/${game}?month=${date.slice(0, 7)}`} className="link-meta">
          ← {config.title} calendar
        </Link>
      </div>
      <SectionHead
        title={`${formatWeekday(date)}, ${formatShortDate(date)}`}
        size="desktop"
        meta={`${config.title} · No. ${ctx.edition}`}
      />
      <div className="mt-6">
        <PuzzleEditor
          // Remount when navigating between dates so state never leaks across.
          key={`${game}:${date}`}
          gameId={game}
          date={date}
          today={currentPuzzleDate()}
          initialStatus={row?.status ?? null}
          initialPayload={JSON.stringify(start, null, 2)}
        />
      </div>
    </>
  );
}
