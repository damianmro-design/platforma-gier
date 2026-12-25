import type { ReactNode } from "react";
import { GRAS_COSTUMES, type GrasCostume } from "@/lib/gras-costumes";

export type GrasMood = "idle" | "happy" | "sad" | "tense";

const INK = "#141029";

function eyesFor(mood: GrasMood) {
  if (mood === "happy") {
    return `<path d="M66 132 Q85 108 104 132 M126 132 Q145 108 164 132" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  }
  const pupil = mood === "tense" ? 7 : 11;
  const brows =
    mood === "sad"
      ? `<path d="M64 96 L102 106 M166 96 L128 106" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
      : "";
  return (
    `<ellipse cx="85" cy="128" rx="22" ry="26" fill="#fff"/><ellipse cx="145" cy="128" rx="22" ry="26" fill="#fff"/>` +
    `<circle cx="90" cy="134" r="${pupil}" fill="${INK}"/><circle cx="150" cy="134" r="${pupil}" fill="${INK}"/>` +
    `<circle cx="94" cy="129" r="4" fill="#fff"/><circle cx="154" cy="129" r="4" fill="#fff"/>` +
    brows
  );
}

function mouthFor(mood: GrasMood) {
  if (mood === "happy") return `<path d="M90 172 Q115 206 140 172 Z" fill="${INK}"/>`;
  if (mood === "sad") return `<path d="M94 190 Q115 172 136 190" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (mood === "tense") return `<ellipse cx="115" cy="184" rx="9" ry="11" fill="${INK}"/>`;
  return `<path d="M92 176 Q115 196 138 176" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
}

const HEART_CHEEKS =
  `<path d="M54 162 C54 156 62 156 62 162 C62 156 70 156 70 162 C70 168 62 174 62 174 C62 174 54 168 54 162 Z" fill="#fff" opacity=".7"/>` +
  `<path d="M160 162 C160 156 168 156 168 162 C168 156 176 156 176 162 C176 168 168 174 168 174 C168 174 160 168 160 162 Z" fill="#fff" opacity=".7"/>`;

export function grasSvg(costume: GrasCostume, mood: GrasMood) {
  const c = costume;
  return [
    `<ellipse cx="115" cy="236" rx="70" ry="10" fill="#000" opacity=".35"/>`,
    c.antenna
      ? `<line x1="115" y1="40" x2="115" y2="14" stroke="${c.light}" stroke-width="6" stroke-linecap="round"/><circle cx="115" cy="12" r="11" fill="${c.tip}"/>`
      : "",
    `<path d="M30 140 C30 70 70 40 115 40 C160 40 200 70 200 140 C200 200 165 228 115 228 C65 228 30 200 30 140 Z" fill="${c.color}"/>`,
    `<path d="M52 120 C56 80 82 58 115 56" stroke="${c.light}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".6"/>`,
    c.eyes ? eyesFor(mood) : "",
    mouthFor(mood),
    c.heartCheeks
      ? HEART_CHEEKS
      : `<ellipse cx="62" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/><ellipse cx="168" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/>`,
    `<path d="M200 150 C222 140 226 116 214 104" stroke="${c.color}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
    c.costume,
  ].join("");
}

/** Graś, wirtualny asystent zaGRAj, w stroju danej gry (slug jak w katalogu). */
export function Gras({
  game,
  mood = "idle",
  size = 120,
  className = "",
}: {
  game: string;
  mood?: GrasMood;
  size?: number;
  className?: string;
}) {
  const costume = GRAS_COSTUMES[game] ?? GRAS_COSTUMES["zakrecone-haslo"];
  return (
    <svg
      viewBox="-10 -6 270 262"
      width={size}
      height={Math.round(size * (262 / 270))}
      style={{ width: size, height: Math.round(size * (262 / 270)) }}
      role="img"
      aria-label={`Graś, asystent gry ${costume.name}`}
      className={`gras-bob shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: grasSvg(costume, mood) }}
    />
  );
}

/** Graś z dymkiem polecenia: używany w trybie bez prowadzącego. */
export function GrasSays({
  game,
  mood = "idle",
  label = "GRAŚ MÓWI",
  title,
  children,
  size = 96,
  aside,
}: {
  game: string;
  mood?: GrasMood;
  label?: string;
  title: ReactNode;
  children?: ReactNode;
  size?: number;
  aside?: ReactNode;
}) {
  const costume = GRAS_COSTUMES[game] ?? GRAS_COSTUMES["zakrecone-haslo"];
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <Gras game={game} mood={mood} size={size} />
      <div className="relative min-w-0 flex-1 rounded-3xl bg-white px-4 py-3 text-slate-950 shadow-[0_16px_40px_rgba(0,0,0,.35)] sm:px-5 sm:py-4">
        <span
          aria-hidden="true"
          className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 bg-white"
        />
        <p className="text-[11px] font-black uppercase tracking-[.16em]" style={{ color: darken(costume.accent) }}>
          {label}
        </p>
        <div className="mt-1 text-base font-black leading-snug sm:text-lg">{title}</div>
        {children && <div className="mt-1 text-sm font-semibold leading-6 text-slate-600">{children}</div>}
        {aside && <div className="mt-3">{aside}</div>}
      </div>
    </div>
  );
}

// Kolor etykiety na białym dymku: przyciemniony akcent gry, żeby był czytelny.
function darken(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = 0.55;
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r}, ${g}, ${b})`;
}
