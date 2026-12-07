import GameCover from "../opengraph-image";

/**
 * The game's cover card again. This page sets its own Open Graph title (the
 * link a shared result carries names the day), and that replaces the image the
 * game segment would otherwise lend it.
 */

export const alt = "Deseret News Games";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ game: string; date: string }> }) {
  return GameCover({ params });
}
