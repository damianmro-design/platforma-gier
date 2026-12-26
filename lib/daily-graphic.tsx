import { readFile } from "node:fs/promises";
import { DAILY_NAME } from "@/lib/daily-name";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { grasSvg } from "@/components/gras";
import { GRAS_COSTUMES } from "@/lib/gras-costumes";
import type { DailyTeaser } from "@/lib/daily-teaser";

// Grafika zagadki dnia na relacje (1080x1920) i do udostępniania linku (1200x630).
export async function renderDailyGraphic(t: DailyTeaser | null, format: "story" | "og") {
  const dir = join(process.cwd(), "assets/og");
  const [black, medium, logoBuf] = await Promise.all([
    readFile(join(dir, "Geist-Black.ttf")),
    readFile(join(dir, "Geist-Medium.ttf")),
    readFile(join(dir, "zagraj-logo.png")),
  ]);
  const logo = `data:image/png;base64,${logoBuf.toString("base64")}`;
  const gras = `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -6 270 262">${grasSvg(GRAS_COSTUMES["zakrecone-haslo"], "happy")}</svg>`,
  ).toString("base64")}`;
  const heart = `data:image/svg+xml;base64,${Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -24 56 48"><path d="M0 20 q-26 -16 -26 -31 q0 -12 12 -12 q9 0 14 9 q5 -9 14 -9 q12 0 12 12 q0 15 -26 31 Z" fill="#f43f5e"/></svg>',
  ).toString("base64")}`;
  const story = format === "story";
  const words = (t?.mask ?? "______ ____").split(" ");
  const longest = Math.max(...words.map((w) => w.length));
  const width = story ? 1080 : 1200;
  const tile = Math.min(story ? 86 : 62, Math.floor((width - 140) / (longest * 1.18)));

  const board = (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: story ? 26 : 18, padding: story ? "54px 30px" : "28px 24px", borderRadius: 40, background: "linear-gradient(180deg, rgba(91,33,182,.55), rgba(10,7,24,.9))", border: "3px solid rgba(167,139,250,.35)", width: "100%" }}>
      {words.map((w, wi) => (
        <div key={wi} style={{ display: "flex", gap: Math.round(tile * 0.14) }}>
          {w.split("").map((ch, ci) => (
            <div key={ci} style={{ width: tile, height: Math.round(tile * 1.32), borderRadius: Math.round(tile * 0.18), display: "flex", alignItems: "center", justifyContent: "center", background: ch === "_" ? "#f4f4f5" : "#22d3ee", color: "#0b0a1c", fontSize: Math.round(tile * 0.7), fontWeight: 900, boxShadow: "inset 0 -6px 0 rgba(0,0,0,.18)" }}>
              {ch === "_" ? "" : ch}
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: story ? "120px 70px 140px" : "44px 60px", background: "#050713", backgroundImage: "radial-gradient(circle at 15% 5%, #7c3aed88, transparent 45%), radial-gradient(circle at 90% 95%, #22d3ee55, transparent 45%)", color: "white", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={story ? 330 : 210} height={story ? 110 : 70} alt="" />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
          <div style={{ display: "flex", fontSize: story ? 40 : 26, fontWeight: 900, letterSpacing: 8, color: "#c4b5fd" }}>{DAILY_NAME.toUpperCase()}{t ? ` #${t.number}` : ""}</div>
          <div style={{ display: "flex", marginTop: story ? 18 : 6, fontSize: story ? 72 : 46, fontWeight: 900, color: "#67e8f9" }}>{t?.category ?? "Odgadnij hasło"}</div>
          <div style={{ display: "flex", marginTop: story ? 60 : 24, width: "100%" }}>{board}</div>
          <div style={{ display: "flex", gap: story ? 16 : 10, marginTop: story ? 40 : 16 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={heart} width={story ? 64 : 38} height={story ? 55 : 33} alt="" />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: story ? 30 : 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gras} width={story ? 200 : 110} height={story ? 194 : 107} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: story ? 50 : 32, fontWeight: 900 }}>Dasz radę?</div>
            <div style={{ display: "flex", marginTop: 8, fontSize: story ? 38 : 26, fontWeight: 500, color: "#e4e4e7" }}>Rozwiąż na zagraj.fun/zagadka</div>
          </div>
        </div>
      </div>
    ),
    {
      width,
      height: story ? 1920 : 630,
      fonts: [
        { name: "Geist", data: black, weight: 900, style: "normal" },
        { name: "Geist", data: medium, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
    },
  );
}
