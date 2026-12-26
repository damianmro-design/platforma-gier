import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "@/lib/og-card";

type Cover = { background: string; color: string; lines: [string, string?]; size: number };
const COVERS: Record<string, Cover> = {
  "co-ludzie-powiedza": { background: "linear-gradient(135deg,#ffe22e,#ff9f0a)", color: "#14110a", lines: ["CO WY", "NA TO?"], size: 58 },
  "zakrecone-haslo": { background: "linear-gradient(145deg,#6d3fc4,#32106a)", color: "#ffffff", lines: ["ZAKRĘCONE", "HASŁO"], size: 54 },
  "va-banque": { background: "linear-gradient(145deg,#7a3c08,#28130b)", color: "#fcd34d", lines: ["LICY", "TACJA"], size: 76 },
  "pod-przykrywka": { background: "linear-gradient(145deg,#0b6a86,#06151e)", color: "#cffafe", lines: ["POD", "PRZYKRYWKĄ"], size: 50 },
  "akta-nocy": { background: "linear-gradient(145deg,#6b1f16,#170706)", color: "#ffedd5", lines: ["AKTA", "NOCY"], size: 76 },
  "tylko-my": { background: "linear-gradient(145deg,#a3195b,#083344)", color: "#ffffff", lines: ["TYLKO", "MY"], size: 76 },
  szyfr: { background: "linear-gradient(145deg,#0e5b6b,#04111a)", color: "#cffafe", lines: ["SZYFR"], size: 88 },
  "polowanie-na-milionera": { background: "linear-gradient(145deg,#4a3110,#080604)", color: "#fcd34d", lines: ["POLOWANIE NA", "MILIONERA"], size: 46 },
  "floor-party": { background: "linear-gradient(145deg,#5b2a86,#151a31)", color: "#ffffff", lines: ["ZASIĘG"], size: 78 },
};
const DEFAULT_COVERS = ["zakrecone-haslo", "co-ludzie-powiedza"];

// Obrazek podglądu linku do Inspiracji (WhatsApp, Messenger, Facebook).
export async function renderInspirationOg(title: string, gameSlugs: string[] = [], footer = "Zobacz pomysły na zagraj.fun") {
  const dir = join(process.cwd(), "assets/og");
  const [black, medium] = await Promise.all([readFile(join(dir, "Geist-Black.ttf")), readFile(join(dir, "Geist-Medium.ttf"))]);
  // Pokazujemy tylko gry z planu lub artykułu. Domyślne okładki są dla stron bez wskazanych gier.
  const known = [...new Set(gameSlugs.filter((slug) => slug in COVERS))].slice(0, 2);
  const chosen = known.length ? known : DEFAULT_COVERS;
  const titleSize = title.length > 62 ? 54 : title.length > 42 ? 62 : title.length > 24 ? 74 : 96;
  const places = chosen.length === 1 ? [{ top: 186, right: 64, turn: "rotate(-4deg)" }] : [{ top: 52, right: 46, turn: "rotate(5deg)" }, { top: 318, right: 92, turn: "rotate(-5deg)" }];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#fbd84c", color: "#14110a", fontFamily: "Geist" }}>
        <div style={{ position: "absolute", display: "flex", right: -170, top: -90, width: 700, height: 700, borderRadius: 700, background: "#e84f93" }} />
        {chosen.map((slug, index) => {
          const cover = COVERS[slug];
          return (
            <div key={slug} style={{ position: "absolute", top: places[index].top, right: places[index].right, transform: places[index].turn, width: 400, height: 246, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 32, border: "7px solid #14110a", boxShadow: "12px 12px 0 #14110a", backgroundImage: cover.background, color: cover.color, fontSize: cover.size, fontWeight: 900, lineHeight: 0.98, letterSpacing: -3 }}>
              {cover.lines.map((line) => <div key={line} style={{ display: "flex" }}>{line}</div>)}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 60, top: 54, bottom: 54, width: 600, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 50, fontWeight: 900, letterSpacing: -3 }}>zaGRAj</div>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 900, lineHeight: 1, letterSpacing: -3 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 500 }}>{footer}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Geist", data: black, weight: 900, style: "normal" }, { name: "Geist", data: medium, weight: 500, style: "normal" }] },
  );
}
