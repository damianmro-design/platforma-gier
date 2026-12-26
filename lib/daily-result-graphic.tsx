import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { grasSvg } from "@/components/gras";
import { GRAS_COSTUMES } from "@/lib/gras-costumes";
import { DAILY_NAME } from "@/lib/daily-name";

export type DailyResult = { number: number; streak: number; mistakes: number; solved: boolean };

const DAYS = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"];

function svgData(svg: string) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

// Wynik zagadki na relację (1080x1920): seria jak w aplikacjach do nauki, serduszka i zaproszenie.
export async function renderDailyResult(r: DailyResult) {
  const dir = join(process.cwd(), "assets/og");
  const [black, medium, logoBuf] = await Promise.all([
    readFile(join(dir, "Geist-Black.ttf")),
    readFile(join(dir, "Geist-Medium.ttf")),
    readFile(join(dir, "zagraj-logo.png")),
  ]);
  const logo = `data:image/png;base64,${logoBuf.toString("base64")}`;
  const gras = svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -6 270 262">${grasSvg(GRAS_COSTUMES["zakrecone-haslo"], r.solved ? "happy" : "sad")}</svg>`);
  const flame = svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -80 120 140"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd25e"/><stop offset=".55" stop-color="#ff8a1f"/><stop offset="1" stop-color="#f43f5e"/></linearGradient></defs><path d="M0 -76 q12 34 38 52 q22 20 16 50 q-8 38 -54 38 q-46 0 -54 -38 q-6 -30 16 -50 q3 22 20 26 q-14 -40 18 -78 Z" fill="url(#a)"/><path d="M0 -10 q8 18 20 28 q10 12 6 26 q-6 18 -26 18 q-20 0 -26 -18 q-3 -14 9 -26 q3 10 10 12 q-6 -22 7 -40 Z" fill="#fff4c2"/></svg>`,
  );
  const heart = (on: boolean) =>
    svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -24 56 48"><path d="M0 20 q-26 -16 -26 -31 q0 -12 12 -12 q9 0 14 9 q5 -9 14 -9 q12 0 12 12 q0 15 -26 31 Z" fill="${on ? "#f43f5e" : "#3f3f46"}"/></svg>`);
  const check = svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#1c0f02" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Warsaw" })).getDay();
  const week = Array.from({ length: 7 }, (_, i) => {
    const offset = 6 - i;
    return { label: DAYS[(today - offset + 7) % 7], done: r.streak > offset, today: offset === 0 };
  });
  const hasStreak = r.streak > 0;
  const left = Math.max(0, 5 - r.mistakes);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", padding: "110px 70px 120px", background: "#050713", backgroundImage: "radial-gradient(circle at 50% 30%, #ff8a1f55, transparent 42%), radial-gradient(circle at 10% 0%, #7c3aed88, transparent 45%), radial-gradient(circle at 90% 100%, #22d3ee44, transparent 45%)", color: "white", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={300} height={100} alt="" />
        <div style={{ display: "flex", marginTop: 40, fontSize: 38, fontWeight: 900, letterSpacing: 8, color: "#c4b5fd" }}>{DAILY_NAME.toUpperCase()} #{r.number}</div>

        {hasStreak ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 50 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={flame} width={300} height={350} alt="" />
            <div style={{ display: "flex", marginTop: -10, fontSize: 200, fontWeight: 900, lineHeight: 1, color: "#ffb02e" }}>{r.streak}</div>
            <div style={{ display: "flex", marginTop: 6, fontSize: 64, fontWeight: 900 }}>{r.streak === 1 ? "dzień serii!" : "dni serii!"}</div>
            <div style={{ display: "flex", gap: 22, marginTop: 50, padding: "28px 34px", borderRadius: 36, background: "rgba(255,255,255,.06)", border: "2px solid rgba(255,255,255,.1)" }}>
              {week.map((d, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", fontSize: 30, fontWeight: 900, color: d.today ? "#ffb02e" : "#a1a1aa" }}>{d.label}</div>
                  <div style={{ width: 76, height: 76, borderRadius: 38, display: "flex", alignItems: "center", justifyContent: "center", background: d.done ? "linear-gradient(180deg,#ffd25e,#ff8a1f)" : "rgba(255,255,255,.08)", border: d.today ? "4px solid #fff" : "4px solid transparent" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {d.done ? <img src={check} width={44} height={44} alt="" /> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 120 }}>
            <div style={{ display: "flex", fontSize: 110, fontWeight: 900, color: r.solved ? "#67e8f9" : "#fda4af" }}>{r.solved ? "Rozwiązane!" : "Prawie!"}</div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 60 }}>
          <div style={{ display: "flex", gap: 18 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={heart(i < left)} width={70} height={60} alt="" />
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 40, fontWeight: 500, color: "#e4e4e7" }}>
            {r.solved ? (r.mistakes === 0 ? "Hasło odgadnięte bez ani jednego błędu" : `Hasło odgadnięte · błędy: ${r.mistakes}/5`) : "Tym razem hasło wygrało"}
          </div>
        </div>

        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "30px 40px", borderRadius: 40, background: "linear-gradient(90deg, rgba(124,58,237,.55), rgba(34,211,238,.35))" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gras} width={170} height={165} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 50, fontWeight: 900 }}>A Ty dasz radę?</div>
            <div style={{ display: "flex", marginTop: 8, fontSize: 40, fontWeight: 500 }}>zagraj.fun/zagadka</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: [
        { name: "Geist", data: black, weight: 900, style: "normal" },
        { name: "Geist", data: medium, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
}
