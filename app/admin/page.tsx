import Link from "next/link";
import SectionHead from "@/components/ui/SectionHead";
import { requireAdmin } from "@/lib/auth/session";
import { reminderList, upcoming } from "@/lib/admin/puzzles";
import { addDays, currentPuzzleDate, formatShortDate } from "@/lib/games/date";
import { MODULES, gameList } from "@/lib/games/registry";

/**
 * The schedule at a glance: for each game, what readers get today, how far
 * ahead puzzles are published, and what's sitting in draft.
 */
export default async function AdminHome() {
  await requireAdmin();
  const today = currentPuzzleDate();
  const [rows, reminders] = await Promise.all([upcoming(today), reminderList()]);

  const summaries = gameList().map((config) => {
    const mine = rows.filter((r) => r.gameId === config.id);
    const published = new Set(mine.filter((r) => r.status === "published").map((r) => r.date));
    const drafts = mine.filter((r) => r.status === "draft").length;

    // Published without a gap from today onwards.
    let through: string | null = null;
    for (let d = today; published.has(d); d = addDays(d, 1)) through = d;

    const todayRow = mine.find((r) => r.date === today);
    const todayLabel =
      todayRow?.status === "published"
        ? "Published"
        : MODULES[config.id].samplePuzzle
          ? "Generated puzzle"
          : "Nothing published";

    return { config, todayLabel, todayOk: todayRow?.status === "published", through, drafts };
  });

  return (
    <>
      <SectionHead title="Puzzles" size="desktop" meta={`Today is ${formatShortDate(today)}`} />
      <p className="deck mt-4" style={{ fontSize: 15, maxWidth: 640 }}>
        Publish a puzzle for a date and readers get it at midnight, Mountain time. When nothing
        is published, readers get a puzzle generated for that date.
      </p>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full" style={{ fontFamily: "var(--font-ui)", fontSize: 14 }}>
          <thead>
            <tr
              className="text-left"
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-ink-2)",
              }}
            >
              <th className="py-2 pr-4">Game</th>
              <th className="py-2 pr-4">Today</th>
              <th className="py-2 pr-4">Published through</th>
              <th className="py-2 pr-4">Upcoming drafts</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {summaries.map(({ config, todayLabel, todayOk, through, drafts }) => (
              <tr key={config.id} style={{ borderTop: "1px solid var(--hair)" }}>
                <td className="py-3.5 pr-4">
                  <span className="display" style={{ fontSize: 17 }}>
                    {config.title}
                  </span>
                </td>
                <td className="py-3.5 pr-4" style={{ color: todayOk ? undefined : "var(--color-ink-2)" }}>
                  {todayLabel}
                </td>
                <td className="py-3.5 pr-4">{through ? formatShortDate(through) : "—"}</td>
                <td className="py-3.5 pr-4">{drafts || "—"}</td>
                <td className="py-3.5 text-right whitespace-nowrap">
                  <Link href={`/admin/${config.id}`} className="link-meta">
                    Calendar →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-12">
        <SectionHead
          title="Daily reminder"
          size="desktop"
          meta={`${reminders.total} signed up`}
        />
        <p className="deck mt-4" style={{ fontSize: 15, maxWidth: 640 }}>
          Readers who asked for an email when the puzzles drop. Nothing is sent yet; this is
          the list a sender would use.
        </p>
        {reminders.rows.length === 0 ? (
          <p className="mt-5" style={{ fontFamily: "var(--font-ui)", fontSize: 14, color: "var(--color-ink-2)" }}>
            No one yet.
          </p>
        ) : (
          <table className="mt-5 w-full" style={{ fontFamily: "var(--font-ui)", fontSize: 14 }}>
            <thead>
              <tr
                className="text-left"
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--color-ink-2)",
                }}
              >
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Account</th>
                <th className="py-2">Signed up</th>
              </tr>
            </thead>
            <tbody>
              {reminders.rows.map((r) => (
                <tr key={r.email} style={{ borderTop: "1px solid var(--hair)" }}>
                  <td className="py-3 pr-4">{r.email}</td>
                  <td className="py-3 pr-4">{r.userId ? "Signed in" : "Guest"}</td>
                  <td className="py-3">
                    {r.createdAt.toLocaleDateString("en-US", {
                      timeZone: "America/Denver",
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
