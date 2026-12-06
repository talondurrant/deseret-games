import NewsBrief from "./NewsBrief";
import { SolvedBadge } from "@/components/ui/Solved";
import type { NewsStory } from "@/lib/news";

const COUNT_WORDS = ["", "the", "both", "all three", "all four", "all five", "all six", "all seven"];

/**
 * Shown once every puzzle of the day is solved — on the hub and on the last
 * results card. A short sign-off, then the day's news: the reader came for the
 * games, and this is the natural next thing to read.
 */
export default function DoneForToday({
  total,
  streak,
  stories,
  wide = false,
}: {
  total: number;
  streak: number;
  stories: NewsStory[];
  wide?: boolean;
}) {
  const all = COUNT_WORDS[total] ?? `all ${total}`;
  const days = streak === 1 ? "day" : "days";

  return (
    <section>
      <div
        className="flex items-start gap-3.5 bg-tint"
        style={{ padding: wide ? "20px 22px" : "18px 18px" }}
      >
        <SolvedBadge size={wide ? 34 : 30} />
        <div className="min-w-0">
          <h2 className="display" style={{ fontSize: wide ? 26 : 22, lineHeight: 1.1 }}>
            You&rsquo;re done for today.
          </h2>
          <p className="deck" style={{ marginTop: 6, fontSize: wide ? 15 : 14 }}>
            You solved {all} of today&rsquo;s puzzles
            {streak > 1 ? <>, and your streak is up to {streak} {days}</> : null}. New ones drop at
            midnight
            {stories.length > 0 ? <> &mdash; until then, here&rsquo;s what&rsquo;s in the news.</> : "."}
          </p>
        </div>
      </div>

      {stories.length > 0 && (
        <div className="mt-6">
          <div className="rule-strong-t pt-3">
            <span className="strap">Now, the news</span>
          </div>
          <NewsBrief stories={stories} wide={wide} />
        </div>
      )}
    </section>
  );
}
