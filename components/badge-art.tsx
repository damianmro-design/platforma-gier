import type { ReactElement } from "react";

// Odznaki zaGRAj: heksagonalny medal w kolorze gry + własny rysunek zamiast emoji.
// Symbol wybieramy po dotychczasowej ikonie (emoji) odznaki, więc działa też dla odznak z bazy.

const W = "#fff";
const G = "#ffd25e";
const D = "#140c2e";

type Sym = () => ReactElement;

const SYMBOLS: Record<string, Sym> = {
  pad: () => (
    <g>
      <path d="M-22 -8 q0 -10 10 -10 h24 q10 0 10 10 l5 18 q2 9 -6 10 q-5 0 -9 -6 l-4 -5 h-20 l-4 5 q-4 6 -9 6 q-8 -1 -6 -10 Z" fill={W} />
      <path d="M-14 -4 v10 M-19 1 h10" stroke={D} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="11" cy="-2" r="2.8" fill="#ec4899" /><circle cx="17" cy="4" r="2.8" fill="#22d3ee" />
    </g>
  ),
  trophy: () => (
    <g>
      <path d="M-14 -20 h28 v10 q0 16 -14 18 q-14 -2 -14 -18 Z" fill={G} />
      <path d="M-14 -15 h-7 q0 12 9 13 M14 -15 h7 q0 12 -9 13" stroke={G} strokeWidth="3.4" fill="none" />
      <rect x="-3.5" y="7" width="7" height="8" fill={G} /><rect x="-12" y="15" width="24" height="6" rx="2" fill={W} />
      <path d="M0 -15 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8 Z" fill={W} />
    </g>
  ),
  flame: () => (
    <g>
      <path d="M0 -24 q4 12 14 18 q8 7 6 18 q-3 14 -20 14 q-17 0 -20 -14 q-2 -11 6 -18 q1 8 7 9 q-5 -14 7 -27 Z" fill="#ff7a2f" />
      <path d="M0 -4 q3 7 8 11 q4 5 2 10 q-2 7 -10 7 q-8 0 -10 -7 q-1 -6 4 -10 q1 4 4 5 q-2 -8 2 -16 Z" fill={G} />
    </g>
  ),
  dice: () => (
    <g>
      <rect x="-19" y="-19" width="38" height="38" rx="9" fill={W} transform="rotate(-10)" />
      <g fill={D} transform="rotate(-10)">
        <circle cx="-9" cy="-9" r="3.6" /><circle cx="9" cy="-9" r="3.6" /><circle cx="0" cy="0" r="3.6" />
        <circle cx="-9" cy="9" r="3.6" /><circle cx="9" cy="9" r="3.6" />
      </g>
    </g>
  ),
  bolt: () => <path d="M6 -26 l-20 30 h12 l-6 22 l22 -31 h-13 Z" fill={G} stroke={W} strokeWidth="2" strokeLinejoin="round" />,
  moon: () => (
    <g>
      <path d="M8 -22 a22 22 0 1 0 14 34 a18 18 0 1 1 -14 -34 Z" fill={G} />
      <path d="M-14 -14 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill={W} />
      <circle cx="14" cy="-14" r="2" fill={W} />
    </g>
  ),
  medal: () => (
    <g>
      <path d="M-12 -24 l7 16 h10 l7 -16 h-7 l-5 11 l-5 -11 Z" fill="#8b5cf6" />
      <circle cx="0" cy="6" r="15" fill={G} stroke={W} strokeWidth="2.5" />
      <text x="0" y="12" textAnchor="middle" fontSize="17" fontWeight="900" fill={D} fontFamily="system-ui,sans-serif">1</text>
    </g>
  ),
  crown: () => (
    <g>
      <path d="M-22 12 l-3 -26 l13 11 l12 -18 l12 18 l13 -11 l-3 26 Z" fill={G} stroke={W} strokeWidth="2" strokeLinejoin="round" />
      <rect x="-22" y="12" width="44" height="7" rx="2" fill={W} />
      <circle cx="0" cy="2" r="3.4" fill="#ec4899" /><circle cx="-11" cy="5" r="2.6" fill="#22d3ee" /><circle cx="11" cy="5" r="2.6" fill="#22d3ee" />
    </g>
  ),
  puzzle: () => (
    <path d="M-20 -20 h12 q-2 -9 8 -9 q10 0 8 9 h12 v12 q9 -2 9 8 q0 10 -9 8 v12 h-12 q2 -9 -8 -9 q-10 0 -8 9 h-12 Z" fill="#4ade80" stroke={W} strokeWidth="2" />
  ),
  star: () => (
    <g>
      <path d="M0 -25 l7.3 14.8 16.4 2.4 -11.9 11.6 2.8 16.3 -14.6 -7.7 -14.6 7.7 2.8 -16.3 -11.9 -11.6 16.4 -2.4 Z" fill={G} stroke={W} strokeWidth="2" strokeLinejoin="round" />
      <path d="M17 -22 l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4 Z" fill={W} />
    </g>
  ),
  magnifier: () => (
    <g>
      <path d="M8 8 l14 14" stroke="#b45309" strokeWidth="8" strokeLinecap="round" />
      <circle cx="-4" cy="-4" r="16" fill="#1e293b" stroke={G} strokeWidth="5" />
      <path d="M-13 -9 q3 -7 10 -8" stroke={W} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".8" />
    </g>
  ),
  detective: () => (
    <g>
      <path d="M-24 -4 q24 -8 48 0 q-4 5 -24 5 q-20 0 -24 -5 Z" fill={W} />
      <path d="M-15 -5 q1 -15 6 -19 q9 4 9 4 q0 0 9 -4 q5 4 6 19 Z" fill={W} />
      <rect x="-15" y="-9" width="30" height="4" fill="#ef4444" />
      <path d="M-14 10 h11 q3 0 3 3 q0 3 3 -3 h11 v6 q0 6 -7 6 h-1 q-6 0 -6 -6 q0 6 -6 6 h-1 q-7 0 -7 -6 Z" fill="#1e293b" stroke={W} strokeWidth="1.6" />
    </g>
  ),
  shades: () => (
    <g>
      <path d="M-26 -6 h52" stroke={W} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M-24 -6 h20 q1 16 -10 16 q-11 0 -10 -16 Z M4 -6 h20 q1 16 -10 16 q-11 0 -10 -16 Z" fill="#1e293b" stroke={W} strokeWidth="2.4" />
      <path d="M-18 -2 l5 -2 M10 -2 l5 -2" stroke="#a78bfa" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  masks: () => (
    <g>
      <path d="M-24 -18 h26 v12 q0 18 -13 20 q-13 -2 -13 -20 Z" fill={W} transform="rotate(-10 -11 -4)" />
      <g transform="rotate(-10 -11 -4)" fill={D}><circle cx="-16" cy="-8" r="2.6" /><circle cx="-6" cy="-8" r="2.6" /><path d="M-17 1 q6 6 12 0" stroke={D} strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
      <path d="M-2 -12 h26 v12 q0 18 -13 20 q-13 -2 -13 -20 Z" fill={G} transform="rotate(12 11 2)" />
      <g transform="rotate(12 11 2)"><circle cx="6" cy="-2" r="2.6" fill={D} /><circle cx="16" cy="-2" r="2.6" fill={D} /><path d="M5 11 q6 -6 12 0" stroke={D} strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
    </g>
  ),
  siren: () => (
    <g>
      <path d="M-14 12 v-12 q0 -14 14 -14 q14 0 14 14 v12 Z" fill="#ef4444" stroke={W} strokeWidth="2" />
      <rect x="-20" y="12" width="40" height="8" rx="2.5" fill={W} />
      <path d="M-6 -4 q0 -5 5 -6" stroke={W} strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M-24 -18 l-5 -5 M24 -18 l5 -5 M0 -24 v-5" stroke={G} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  mic: () => (
    <g>
      <rect x="-9" y="-26" width="18" height="30" rx="9" fill={W} />
      <path d="M-9 -16 h18 M-9 -10 h18 M-9 -4 h18" stroke="#a78bfa" strokeWidth="2" />
      <path d="M-16 -4 q0 18 16 18 q16 0 16 -18" stroke={G} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M0 14 v9 M-9 23 h18" stroke={G} strokeWidth="3.4" strokeLinecap="round" />
    </g>
  ),
  target: () => (
    <g>
      <circle r="22" fill={W} /><circle r="15" fill="#ef4444" /><circle r="8" fill={W} /><circle r="3.4" fill="#ef4444" />
      <path d="M2 -2 l22 -20" stroke={G} strokeWidth="3" strokeLinecap="round" />
      <path d="M24 -22 l-1 -6 M24 -22 l6 1" stroke={G} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  money: () => (
    <g>
      <path d="M-6 -22 h12 l-3 6 q19 7 19 24 q0 14 -18 14 h-8 q-18 0 -18 -14 q0 -17 19 -24 Z" fill={G} stroke={W} strokeWidth="2" strokeLinejoin="round" />
      <text x="0" y="13" textAnchor="middle" fontSize="18" fontWeight="900" fill={D} fontFamily="system-ui,sans-serif">Ż</text>
    </g>
  ),
  people: () => (
    <g>
      <circle cx="-11" cy="-10" r="7" fill="#a78bfa" /><path d="M-24 14 q0 -15 13 -15 q13 0 13 15 Z" fill="#a78bfa" />
      <circle cx="10" cy="-12" r="8.5" fill={W} /><path d="M-5 18 q0 -18 15 -18 q15 0 15 18 Z" fill={W} />
    </g>
  ),
  wheel: () => (
    <g>
      {["#ef4444", "#f59e0b", "#22c55e", "#22d3ee", "#8b5cf6", "#ec4899"].map((c, i) => (
        <path key={c} d="M0 0 L0 -22 A22 22 0 0 1 19.05 -11 Z" fill={c} transform={`rotate(${i * 60})`} />
      ))}
      <circle r="22" fill="none" stroke={W} strokeWidth="3" /><circle r="5" fill={W} />
      <path d="M-5 -29 h10 l-5 8 Z" fill={G} />
    </g>
  ),
  folder: () => (
    <g>
      <path d="M-24 -16 h16 l5 5 h27 v29 h-48 Z" fill="#c2884a" />
      <path d="M-24 -6 h48 v24 h-48 Z" fill="#e3a764" />
      <rect x="-12" y="0" width="24" height="9" fill={W} transform="rotate(-6)" />
      <text x="0" y="7" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#ef4444" fontFamily="system-ui,sans-serif" transform="rotate(-6)">TAJNE</text>
    </g>
  ),
  lock: () => (
    <g>
      <path d="M-11 -4 v-8 q0 -12 11 -12 q11 0 11 12 v8" stroke={W} strokeWidth="5" fill="none" />
      <rect x="-18" y="-6" width="36" height="28" rx="6" fill={G} />
      <circle cx="0" cy="5" r="4" fill={D} /><rect x="-1.8" y="6" width="3.6" height="8" fill={D} />
    </g>
  ),
  heart: () => (
    <path d="M0 20 q-26 -16 -26 -31 q0 -12 12 -12 q9 0 14 9 q5 -9 14 -9 q12 0 12 12 q0 15 -26 31 Z" fill="#ec4899" stroke={W} strokeWidth="2.4" strokeLinejoin="round" />
  ),
  gavel: () => (
    <g>
      <rect x="-20" y="16" width="40" height="7" rx="2.5" fill={W} />
      <g transform="rotate(-35)">
        <rect x="-16" y="-18" width="26" height="12" rx="3" fill={G} />
        <rect x="-5" y="-6" width="5" height="28" rx="2" fill="#c2884a" />
      </g>
    </g>
  ),
  dynamite: () => (
    <g>
      <rect x="-16" y="-12" width="10" height="30" rx="3" fill="#ef4444" /><rect x="-5" y="-12" width="10" height="30" rx="3" fill="#ef4444" /><rect x="6" y="-12" width="10" height="30" rx="3" fill="#ef4444" />
      <rect x="-18" y="0" width="36" height="5" fill={W} />
      <path d="M0 -12 q0 -8 8 -10" stroke={W} strokeWidth="2" fill="none" />
      <path d="M10 -24 l2 4 4 1 -4 2 -1 4 -2 -4 -4 -1 4 -2 Z" fill={G} />
    </g>
  ),
  diamond: () => (
    <g>
      <path d="M-22 -8 l9 -13 h26 l9 13 l-22 28 Z" fill="#a78bfa" stroke={W} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-22 -8 h44 M-13 -21 l5 13 l8 -13 l8 13 l5 -13 M-8 -8 l8 28 l8 -28" stroke={W} strokeWidth="1.6" fill="none" opacity=".8" />
    </g>
  ),
  bow: () => (
    <g>
      <path d="M-10 -24 q-16 24 0 48" stroke="#c2884a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M-10 -24 l0 48" stroke={W} strokeWidth="1.4" />
      <path d="M-10 0 h32" stroke={W} strokeWidth="3" strokeLinecap="round" />
      <path d="M22 0 l-7 -5 v10 Z" fill={G} />
      <path d="M-6 0 l-5 -4 M-6 0 l-5 4" stroke="#ef4444" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  ),
  ninja: () => (
    <g>
      <circle r="21" fill="#1e1b4b" stroke={W} strokeWidth="2" />
      <rect x="-21" y="-7" width="42" height="11" fill="#fca5a5" opacity=".9" />
      <path d="M-12 -2 l7 2 M12 -2 l-7 2" stroke={D} strokeWidth="3" strokeLinecap="round" />
      <path d="M19 -8 l9 -6 M19 -4 l10 1" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  swap: () => (
    <g fill="none" stroke={G} strokeWidth="4.4" strokeLinecap="round">
      <path d="M-18 -4 q0 -16 18 -16 h8" /><path d="M4 -27 l7 7 l-7 7" />
      <path d="M18 4 q0 16 -18 16 h-8" stroke={W} /><path d="M-4 27 l-7 -7 l7 -7" stroke={W} />
    </g>
  ),
  ice: () => (
    <g>
      <path d="M-18 -10 l18 -12 l18 12 v20 l-18 12 l-18 -12 Z" fill="#7dd3fc" stroke={W} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-18 -10 l18 10 l18 -10 M0 0 v22" stroke={W} strokeWidth="1.6" opacity=".8" />
      <path d="M-10 -10 l6 -4" stroke={W} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  brain: () => (
    <g>
      <path d="M0 -20 q-6 -6 -14 -2 q-10 0 -10 10 q-6 6 -2 14 q-2 10 8 13 q6 7 18 3 Z" fill="#f9a8d4" stroke={W} strokeWidth="2" />
      <path d="M0 -20 q6 -6 14 -2 q10 0 10 10 q6 6 2 14 q2 10 -8 13 q-6 7 -18 3 Z" fill="#f9a8d4" stroke={W} strokeWidth="2" />
      <path d="M-12 -8 q6 2 6 8 M12 -8 q-6 2 -6 8 M-14 8 q6 0 8 6 M14 8 q-6 0 -8 6" stroke="#db2777" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  ),
  diamondSmall: () => <path d="M0 -22 l18 22 l-18 22 l-18 -22 Z" fill={G} stroke={W} strokeWidth="2.4" strokeLinejoin="round" />,
};

const BY_ICON: Record<string, string> = {
  "🎮": "pad", "🏆": "trophy", "🔥": "flame", "🎲": "dice", "⚡": "bolt", "🌙": "moon",
  "🥇": "medal", "👑": "crown", "🧩": "puzzle", "🌟": "star", "⭐": "star", "🔍": "magnifier",
  "🔎": "magnifier", "🕵️": "detective", "🕵": "detective", "🕶️": "shades", "🕶": "shades",
  "🎭": "masks", "🚨": "siren", "🎙️": "mic", "🎙": "mic", "🎯": "target", "🏅": "medal",
  "💰": "money", "👥": "people", "🎡": "wheel", "📁": "folder", "🔐": "lock", "♡": "heart",
  "◆": "gavel", "🧨": "dynamite", "💎": "diamond", "🏹": "bow", "🥷": "ninja", "🔄": "swap",
  "🧊": "ice", "🧠": "brain",
};

const GAME_COLORS: Record<string, [string, string]> = {
  "polowanie-na-milionera": ["#f59e0b", "#7c2d12"],
  "co-ludzie-powiedza": ["#fb923c", "#9a3412"],
  "zakrecone-haslo": ["#c084fc", "#581c87"],
  "pod-przykrywka": ["#f43f5e", "#4c0519"],
  "akta-nocy": ["#60a5fa", "#172554"],
  szyfr: ["#22d3ee", "#164e63"],
  "floor-party": ["#2dd4bf", "#134e4a"],
  "tylko-my": ["#f472b6", "#831843"],
  "va-banque": ["#34d399", "#064e3b"],
};

export default function BadgeArt({
  icon,
  gameSlug,
  earned = true,
  size = 48,
  className = "",
}: {
  icon?: string | null;
  gameSlug?: string | null;
  earned?: boolean;
  size?: number;
  className?: string;
}) {
  const key = BY_ICON[(icon ?? "").trim()] ?? BY_ICON[(icon ?? "").replace(/\uFE0F/g, "")] ?? "medal";
  const Symbol = SYMBOLS[key] ?? SYMBOLS.medal;
  const [light, dark] = (gameSlug && GAME_COLORS[gameSlug]) || ["#8b5cf6", "#2e1065"];
  const uid = `b${key}${(gameSlug ?? "g").replace(/[^a-z]/g, "")}`;
  return (
    <svg
      viewBox="-40 -40 80 80"
      data-artwork="true"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{
        width: size,
        height: size,
        display: "inline-block",
        flex: "0 0 auto",
        filter: earned ? "drop-shadow(0 6px 10px rgba(0,0,0,.45))" : "grayscale(1) brightness(.75)",
        opacity: earned ? 1 : 0.45,
      }}
    >
      <defs>
        <linearGradient id={`${uid}r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6c9" /><stop offset=".45" stopColor={light} /><stop offset="1" stopColor={dark} />
        </linearGradient>
        <radialGradient id={`${uid}f`} cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor={light} stopOpacity=".55" /><stop offset=".55" stopColor={dark} /><stop offset="1" stopColor="#0b0618" />
        </radialGradient>
      </defs>
      <path d="M0 -38 L33 -19 V19 L0 38 L-33 19 V-19 Z" fill={`url(#${uid}r)`} />
      <path d="M0 -32 L27.7 -16 V16 L0 32 L-27.7 16 V-16 Z" fill={`url(#${uid}f)`} />
      <path d="M0 -32 L27.7 -16 V-6 Q0 -18 -27.7 -6 V-16 Z" fill="#fff" opacity=".08" />
      <g transform="scale(.82)">
        <Symbol />
      </g>
    </svg>
  );
}

/** Gra odznaki odczytana z jej kodu, np. "game:pod-przykrywka:detective". */
export function badgeGameFromCode(code?: string | null) {
  const m = /^game:([a-z-]+):/.exec(code ?? "");
  return m ? m[1] : null;
}
