import "server-only";

/**
 * Today's Deseret News stories, for the "you're done — now the news" moments
 * on the hub and the results card. Read from deseret.com's public RSS feed and
 * cached for fifteen minutes, so a busy morning makes four requests an hour,
 * not one per reader.
 *
 * The feed is a nice-to-have: if it is slow, down or changes shape, the
 * surfaces that use it simply render nothing.
 */

export interface NewsStory {
  title: string;
  url: string;
  /** "Sports", "Utah", "Faith" — from the story's URL path. */
  section: string;
  author: string | null;
  /** A small crop from deseret.com's image resizer, or null. */
  image: string | null;
  publishedAt: string;
}

const FEED_URL = "https://www.deseret.com/arc/outboundfeeds/rss/?outputType=xml";
const REVALIDATE_SECONDS = 900;
/** Keep the brief varied: a big game day shouldn't make it all sports. */
const PER_SECTION = 2;

export async function latestNews(limit = 4): Promise<NewsStory[]> {
  try {
    const response = await fetch(FEED_URL, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return [];
    return pick(parseFeed(await response.text()), limit);
  } catch {
    return [];
  }
}

function pick(stories: NewsStory[], limit: number): NewsStory[] {
  // Feed order is the newsroom's own priority, so keep it.
  const perSection = new Map<string, number>();
  const chosen: NewsStory[] = [];
  for (const story of stories) {
    const seen = perSection.get(story.section) ?? 0;
    if (seen >= PER_SECTION) continue;
    perSection.set(story.section, seen + 1);
    chosen.push(story);
    if (chosen.length === limit) break;
  }
  return chosen;
}

function parseFeed(xml: string): NewsStory[] {
  const stories: NewsStory[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    // The body is the bulk of each item and nothing here needs it.
    const head = item.replace(/<content:encoded>[\s\S]*?<\/content:encoded>/, "");
    const title = text(tag(head, "title"));
    const url = text(tag(head, "link"));
    if (!title || !url.startsWith("https://www.deseret.com/")) continue;

    const date = new Date(text(tag(head, "pubDate")));
    const image = head.match(/<media:content[^>]*\burl="([^"]+)"/)?.[1];

    stories.push({
      title,
      url,
      section: sectionOf(url),
      author: text(tag(head, "dc:creator")) || null,
      image: image ? thumbnail(decode(image)) : null,
      publishedAt: Number.isNaN(date.getTime()) ? "" : date.toISOString(),
    });
  }
  return stories;
}

function tag(xml: string, name: string): string {
  return xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "";
}

/** Unwrap CDATA, decode entities, collapse the feed's stray whitespace. */
function text(raw: string): string {
  const inner = raw.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
  return decode(inner).replace(/\s+/g, " ").trim();
}

function decode(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const SECTIONS: Record<string, string> = {
  utah: "Utah",
  sports: "Sports",
  faith: "Faith",
  opinion: "Opinion",
  magazine: "Magazine",
  politics: "Politics",
  "u-s-world": "U.S. & World",
  "family-living": "Family",
  entertainment: "Entertainment",
  business: "Business",
};

/** `https://www.deseret.com/sports/2026/12/06/…` → "Sports". */
function sectionOf(url: string): string {
  const slug = new URL(url).pathname.split("/").filter(Boolean)[0] ?? "";
  if (SECTIONS[slug]) return SECTIONS[slug];
  if (!slug || /^\d+$/.test(slug)) return "News";
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** The feed's crops are 980×600; the brief never shows one wider than 320. */
function thumbnail(url: string): string {
  try {
    const u = new URL(url);
    if (!u.pathname.startsWith("/resizer/")) return url;
    u.searchParams.set("width", "320");
    u.searchParams.set("height", "196");
    return u.toString();
  } catch {
    return url;
  }
}
