import { ImageResponse } from "next/og";
import { join } from "node:path";
import { readFile } from "node:fs/promises";

/** The card a shared link unfurls to: the masthead logo over a yellow rule. */

export const alt = "Deseret News Games — daily puzzles";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const logo = await readFile(join(process.cwd(), "public/brand/logo-primary.svg"), "base64");

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          borderBottom: "28px solid #ffd217",
        }}
      >
        <img src={`data:image/svg+xml;base64,${logo}`} width={760} height={95} alt="" />
        <div
          style={{
            marginTop: 40,
            fontSize: 44,
            letterSpacing: "0.3em",
            color: "#1e1e1e",
            fontWeight: 700,
          }}
        >
          GAMES
        </div>
        <div style={{ marginTop: 24, fontSize: 30, color: "#555" }}>
          New puzzles every day
        </div>
      </div>
    ),
    size,
  );
}
