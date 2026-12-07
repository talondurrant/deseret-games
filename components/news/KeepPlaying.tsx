import Link from "next/link";
import NewsBrief from "./NewsBrief";
import { GameMark } from "@/components/ui/GameArt";
import { TodayProgress } from "@/components/ui/Solved";
import type { HubGame } from "@/components/hub/useHubModel";
import type { NewsStory } from "@/lib/news";

/**
 * The counterpart to `DoneForToday` on a results card when today's set isn't
 * finished: a nudge back to the puzzles still waiting, then the day's news
 * underneath for whoever would rather read.
 */
export default function KeepPlaying({
  all,
  remaining,
  stories,
  wide = false,
}: {
  /** Every game of the day, for the progress strip. */
  all: HubGame[];
  /** The unsolved games to offer, in hub order. */
  remaining: HubGame[];
  stories: NewsStory[];
  wide?: boolean;
}) {
  const left = remaining.length === 1 ? "One puzzle left" : `${remaining.length} puzzles left`;

  return (
    <section>
      <div className="bg-tint" style={{ padding: wide ? "20px 22px" : "18px 18px" }}>
        <h2 className="display" style={{ fontSize: wide ? 26 : 22, lineHeight: 1.1 }}>
          Keep going.
        </h2>
        <p className="deck" style={{ marginTop: 6, fontSize: wide ? 15 : 14 }}>
          {left} today &mdash; finish the set before they turn over at midnight.
        </p>
        <TodayProgress states={all.map((g) => g.status)} className="mt-4" />

        <div
          className="mt-4 grid gap-2.5"
          style={{
            gridTemplateColumns: wide
              ? `repeat(${Math.min(remaining.length, 4)}, minmax(0, 1fr))`
              : "minmax(0, 1fr)",
          }}
        >
          {remaining.map(({ config, listMeta, ctaLabel }) => (
            <Link
              key={config.id}
              href={`/games/${config.id}`}
              className="row-hover flex items-center gap-3 bg-paper"
              style={{ padding: "12px 14px", border: "1px solid var(--hair-14)" }}
            >
              <GameMark gameId={config.id} size={32} />
              <span className="min-w-0 flex-1">
                <span className="display block" style={{ fontSize: 16, lineHeight: 1.15 }}>
                  {config.title}
                </span>
                <span
                  className="block truncate"
                  style={{
                    marginTop: 3,
                    fontFamily: "var(--font-ui)",
                    fontSize: 11.5,
                    color: "var(--color-ink-2)",
                  }}
                >
                  {listMeta}
                </span>
              </span>
              <span
                className="shrink-0"
                style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 13 }}
              >
                {ctaLabel}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {stories.length > 0 && (
        <div className="mt-6">
          <div className="rule-strong-t pt-3">
            <span className="strap">Read next</span>
          </div>
          <NewsBrief stories={stories} wide={wide} />
        </div>
      )}
    </section>
  );
}
