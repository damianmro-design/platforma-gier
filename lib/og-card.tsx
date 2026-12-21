import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Wspólny wygląd obrazków do udostępniania linków (Messenger, WhatsApp, Facebook, X).
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

type Accent = "violet" | "gold" | "pink" | "yellow" | "cyan" | "red";

const ACCENTS: Record<Accent, [string, string]> = {
  violet: ["#8b5cf6", "#22d3ee"],
  gold: ["#fbbf24", "#f97316"],
  pink: ["#ec4899", "#a855f7"],
  yellow: ["#facc15", "#f97316"],
  cyan: ["#22d3ee", "#6366f1"],
  red: ["#ef4444", "#a855f7"],
};

type OgCardOptions = {
  kicker: string;
  title: string;
  subtitle?: string;
  chips?: string[];
  code?: string;
  accent?: Accent;
};

async function loadAssets() {
  const dir = join(process.cwd(), "assets/og");
  const [black, medium, logo] = await Promise.all([
    readFile(join(dir, "Geist-Black.ttf")),
    readFile(join(dir, "Geist-Medium.ttf")),
    readFile(join(dir, "zagraj-logo.png")),
  ]);
  return { black, medium, logo: `data:image/png;base64,${logo.toString("base64")}` };
}

export async function renderOgCard({ kicker, title, subtitle, chips = [], code, accent = "violet" }: OgCardOptions) {
  const { black, medium, logo } = await loadAssets();
  const [from, to] = ACCENTS[accent];
  const titleSize = title.length > 28 ? 76 : title.length > 18 ? 92 : 112;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "#050713",
          backgroundImage: `radial-gradient(circle at 10% 0%, ${from}55, transparent 45%), radial-gradient(circle at 95% 100%, ${to}44, transparent 45%)`,
          color: "white",
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={240} height={80} alt="" />
          <div style={{ display: "flex", fontSize: 26, fontWeight: 500, color: "#a1a1aa" }}>www.zagraj.fun</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              fontWeight: 900,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: from,
            }}
          >
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 14, fontSize: titleSize, fontWeight: 900, lineHeight: 1, letterSpacing: -3 }}>
            {title}
          </div>
          {subtitle ? (
            <div style={{ display: "flex", marginTop: 22, fontSize: 32, fontWeight: 500, color: "#d4d4d8", maxWidth: 1000, lineHeight: 1.3 }}>
              {subtitle}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {chips.map((chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: "2px solid rgba(255,255,255,.16)",
                  background: "rgba(255,255,255,.06)",
                  fontSize: 26,
                  fontWeight: 500,
                  color: "#e4e4e7",
                }}
              >
                {chip}
              </div>
            ))}
          </div>
          {code ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "14px 30px",
                borderRadius: 24,
                backgroundImage: `linear-gradient(90deg, ${from}, ${to})`,
                fontSize: 30,
                fontWeight: 900,
              }}
            >
              <span style={{ display: "flex", fontWeight: 500 }}>kod</span>
              <span style={{ display: "flex", fontSize: 52, letterSpacing: 8 }}>{code}</span>
            </div>
          ) : null}
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Geist", data: black, weight: 900, style: "normal" },
        { name: "Geist", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
