import { ImageResponse } from "next/og";
import { ART } from "@/games/art";
import { TONES } from "@/games/shared/art/palette";
import { COVER } from "@/games/shared/art/scene";
import { flattenArt } from "@/games/shared/art/flatten";
import { GAMES } from "@/lib/games/registry";

/**
 * The card a shared game link unfurls to: the game's cover art over its name
 * and rule, on the masthead's yellow rule. Covers the dated URLs too.
 */

export const alt = "Deseret News Games";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const config = GAMES[game];
  const art = ART[game];

  const pad = 16;
  const cover = art ? flattenArt(<art.Cover tone={TONES.paper} />) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: "#ffffff",
          borderBottom: "24px solid #ffd217",
          padding: "44px 60px 0",
        }}
      >
        {cover && (
          <svg
            width={824}
            height={369}
            viewBox={`${-pad} ${-pad} ${COVER.w + pad * 2} ${COVER.h + pad * 2}`}
          >
            {cover}
          </svg>
        )}
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 28 }}>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#000000", letterSpacing: "-0.02em" }}>
            {config?.title ?? "Games"}
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#ffd217" }}>.</div>
        </div>
        <div style={{ marginTop: 6, fontSize: 26, letterSpacing: "0.24em", color: "#424242", fontWeight: 700 }}>
          DESERET NEWS GAMES
        </div>
      </div>
    ),
    size,
  );
}
