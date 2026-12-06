import { ImageResponse } from "next/og";
import { ART } from "@/games/art";
import { TONES } from "@/games/shared/art/palette";
import { COVER } from "@/games/shared/art/scene";
import { flattenArt } from "@/games/shared/art/flatten";
import { GAMES } from "@/lib/games/registry";
import { challengerName, decodeChallenge } from "@/lib/games/challenge";
import { formatShortClock } from "@/lib/games/format";
import { formatShortDate } from "@/lib/games/date";

/**
 * The unfurl for a friend's challenge. It does the asking before anyone
 * taps: the number to beat, big, over the game's cover art.
 */

export const alt = "A Deseret News Games challenge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ game: string; date: string; token: string }>;
}) {
  const { game, date, token } = await params;
  const config = GAMES[game];
  const art = ART[game];
  const challenge = decodeChallenge(token);

  const pad = 16;
  const cover = art ? flattenArt(<art.Cover tone={TONES.paper} />) : null;
  const headline = challenge?.won
    ? `Can you beat ${formatShortClock(challenge.elapsedMs)}?`
    : "Your turn.";
  const versus = challenge?.versus;
  const detail = challenge
    ? [
        `${challengerName(challenge)} ${challenge.won ? "solved" : "tried"} it`,
        versus && challenge.won ? `${versus.value} ${versus.unit}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: "#ffffff",
          borderBottom: "24px solid #ffd217",
          padding: "0 64px",
          gap: 48,
        }}
      >
        {cover && (
          <svg
            width={460}
            height={206}
            viewBox={`${-pad} ${-pad} ${COVER.w + pad * 2} ${COVER.h + pad * 2}`}
          >
            {cover}
          </svg>
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 24, letterSpacing: "0.2em", color: "#424242", fontWeight: 700 }}>
            {`${(config?.title ?? "Games").toUpperCase()} · ${formatShortDate(date).toUpperCase()}`}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontSize: 84,
              lineHeight: 1,
              fontWeight: 700,
              color: "#000000",
              letterSpacing: "-0.02em",
            }}
          >
            {headline}
          </div>
          {detail && (
            <div style={{ display: "flex", marginTop: 22, fontSize: 34, color: "#424242" }}>
              {detail}
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 34,
              background: "#000000",
              color: "#ffffff",
              fontSize: 28,
              fontWeight: 700,
              padding: "14px 26px",
            }}
          >
            Play the same puzzle →
          </div>
        </div>
      </div>
    ),
    size,
  );
}
