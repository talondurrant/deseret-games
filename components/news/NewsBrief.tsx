import { ArrowUpRight } from "lucide-react";
import { SITE_URL } from "@/lib/site";
import type { NewsStory } from "@/lib/news";

/**
 * A short run of today's Deseret News stories. Headlines in the display face,
 * section kickers, small photos — the same furniture as a section front, so it
 * reads as the newspaper rather than as an ad unit.
 *
 * `wide` lays the stories out as a row of cards (desktop hub); otherwise
 * they're a hairline list with thumbnails.
 */
export default function NewsBrief({
  stories,
  wide = false,
}: {
  stories: NewsStory[];
  wide?: boolean;
}) {
  if (stories.length === 0) return null;

  return (
    <div>
      {wide ? (
        <div className="mt-4 grid grid-cols-4 gap-5">
          {stories.map((story) => (
            <a key={story.url} href={story.url} className="group block">
              <Photo story={story} className="aspect-[320/196] w-full" />
              <Kicker story={story} className="mt-3" />
              <Headline story={story} size={17} />
            </a>
          ))}
        </div>
      ) : (
        <ul className="mt-1">
          {stories.map((story, i) => (
            <li key={story.url} style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}>
              <a href={story.url} className="group flex items-start gap-3.5 py-3.5">
                <Photo story={story} className="shrink-0" style={{ width: 88, height: 54 }} />
                <span className="min-w-0">
                  <Kicker story={story} />
                  <Headline story={story} size={15} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <a
        href={SITE_URL}
        className="link-meta mt-3 inline-flex items-center gap-1"
        style={{ fontSize: 12 }}
      >
        More on deseret.com
        <ArrowUpRight size={13} strokeWidth={2} />
      </a>
    </div>
  );
}

function Photo({
  story,
  className,
  style,
}: {
  story: NewsStory;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!story.image) {
    return <span className={`block bg-tint ${className ?? ""}`} style={style} aria-hidden />;
  }
  return (
    // Third-party resizer URLs, already cropped to size — next/image would only
    // re-proxy them.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={story.image}
      alt=""
      loading="lazy"
      className={`block bg-tint object-cover ${className ?? ""}`}
      style={style}
    />
  );
}

function Kicker({ story, className }: { story: NewsStory; className?: string }) {
  return (
    <span
      className={`block ${className ?? ""}`}
      style={{
        fontFamily: "var(--font-ui)",
        fontWeight: 600,
        fontSize: 9.5,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: "var(--color-true)",
      }}
    >
      {story.section}
    </span>
  );
}

function Headline({ story, size }: { story: NewsStory; size: number }) {
  return (
    <span
      className="display mt-1.5 block group-hover:underline"
      style={{ fontSize: size, lineHeight: 1.22 }}
    >
      {story.title}
    </span>
  );
}
