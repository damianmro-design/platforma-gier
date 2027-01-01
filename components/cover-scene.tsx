import type { ReactElement } from "react";

// Ilustrowane, ruchome tła profilu (okładki ze sklepu). Rysowane w SVG 800x200,
// przycinane do kształtu okładki (karta w sklepie i szeroka okładka profilu).
// Animacje w globals.css (klasy zc-*), wyłączane przy prefers-reduced-motion.

const SVG_PROPS = {
  viewBox: "0 0 800 200",
  width: "100%",
  height: "100%",
  preserveAspectRatio: "xMidYMid slice",
  "data-artwork": "true",
  "aria-hidden": true,
  focusable: false,
} as const;

function Stars({ seed = 1, count = 26, color = "#fff" }: { seed?: number; count?: number; color?: string }) {
  const stars = Array.from({ length: count }, (_, i) => {
    const x = (i * 131 * seed + 37) % 800;
    const y = (i * 53 * seed + 11) % 120;
    const r = 0.8 + ((i * 7) % 3) * 0.5;
    return <circle key={i} cx={x} cy={y} r={r} fill={color} className="zc-twinkle" style={{ animationDelay: `${(i % 7) * 0.45}s` }} />;
  });
  return <g>{stars}</g>;
}

function NeonSign() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <pattern id="zc-brick" width="60" height="30" patternUnits="userSpaceOnUse">
          <rect width="60" height="30" fill="#1a1030" />
          <path d="M0 15 H60 M30 0 V15 M0 15 V30 M60 15 V30" stroke="#2b1b4d" strokeWidth="3" />
        </pattern>
        <filter id="zc-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="800" height="200" fill="url(#zc-brick)" />
      <rect width="800" height="200" fill="#0b0618" opacity=".45" />
      <g filter="url(#zc-glow)" fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight="900" textAnchor="middle">
        <text x="400" y="118" fontSize="74" fill="none" stroke="#ff5fc8" strokeWidth="5" className="zc-flicker">GRAMY?</text>
        <path d="M250 150 H550" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" className="zc-flicker" style={{ animationDelay: ".9s" }} />
        <circle cx="210" cy="96" r="12" fill="none" stroke="#ffd23f" strokeWidth="5" className="zc-flicker" style={{ animationDelay: "1.6s" }} />
        <circle cx="590" cy="96" r="12" fill="none" stroke="#ffd23f" strokeWidth="5" className="zc-flicker" style={{ animationDelay: "2.1s" }} />
      </g>
    </svg>
  );
}

function OceanWaves() {
  const wave = (y: number, amp: number) => {
    let d = `M0 ${y}`;
    for (let x = 0; x <= 1600; x += 100) d += ` Q${x + 50} ${y - amp} ${x + 100} ${y}`;
    return d + " V200 H0 Z";
  };
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="zc-sea-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c4a6e" /><stop offset=".6" stopColor="#0891b2" /><stop offset="1" stopColor="#67e8f9" />
        </linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-sea-sky)" />
      <circle cx="640" cy="52" r="26" fill="#ecfeff" opacity=".9" />
      <g className="zc-drift-slow"><path d={wave(110, 14)} fill="#0e7490" opacity=".75" /></g>
      <g className="zc-drift"><path d={wave(135, 12)} fill="#155e75" opacity=".85" /></g>
      <g className="zc-drift-fast"><path d={wave(160, 10)} fill="#083344" /></g>
    </svg>
  );
}

function Holiday() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="zc-hol-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d28d9" /><stop offset=".5" stopColor="#db2777" /><stop offset="1" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-hol-sky)" />
      <circle cx="400" cy="128" r="58" fill="#fde68a" className="zc-pulse" />
      <rect y="128" width="800" height="72" fill="#4c1d95" />
      <g stroke="#fde68a" strokeWidth="3" opacity=".55" className="zc-shimmer">
        <path d="M340 142 H460 M355 156 H445 M370 170 H430 M384 184 H416" />
      </g>
      <g fill="#1e0b3a">
        <path d="M120 200 C126 150 132 110 150 70 L156 72 C140 112 136 152 134 200 Z" />
        <path d="M152 70 C120 60 96 72 84 90 C108 78 128 78 152 74 Z M152 70 C170 46 196 44 214 54 C192 56 174 62 154 74 Z M152 72 C176 70 200 82 210 100 C188 86 170 82 152 76 Z M150 72 C132 50 110 44 92 50 C114 56 132 62 148 76 Z" className="zc-sway" />
        <path d="M660 200 C664 160 668 130 680 100 L685 102 C675 132 672 162 672 200 Z" />
        <path d="M682 100 C660 92 642 100 634 114 C652 104 666 104 682 104 Z M682 100 C696 82 716 80 730 88 C712 90 698 94 684 104 Z" className="zc-sway" style={{ animationDelay: "1s" }} />
      </g>
      <path d="M520 60 q8 -8 16 0 q8 -8 16 0" stroke="#1e0b3a" strokeWidth="3" fill="none" className="zc-fly" />
    </svg>
  );
}

function Retro80s() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="zc-sw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a0638" /><stop offset="1" stopColor="#7a1268" />
        </linearGradient>
        <linearGradient id="zc-sw-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" /><stop offset="1" stopColor="#ff3d9a" />
        </linearGradient>
        <clipPath id="zc-sw-clip"><rect width="800" height="112" /></clipPath>
      </defs>
      <rect width="800" height="112" fill="url(#zc-sw-sky)" />
      <rect y="112" width="800" height="88" fill="#0a0320" />
      <Stars seed={3} count={14} />
      <g clipPath="url(#zc-sw-clip)">
        <circle cx="400" cy="112" r="70" fill="url(#zc-sw-sun)" />
        <g fill="#5a0f52"><rect x="320" y="82" width="160" height="4" /><rect x="320" y="94" width="160" height="6" /><rect x="320" y="105" width="160" height="7" /></g>
      </g>
      <g fill="#22d3ee" opacity=".9"><polygon points="40,112 120,60 200,112" /><polygon points="600,112 690,52 780,112" /></g>
      <g stroke="#e879f9" strokeWidth="1.6" opacity=".85">
        {[-500, -320, -160, 0, 160, 320, 500].map((dx) => <line key={dx} x1="400" y1="112" x2={400 + dx * 1.8} y2="200" />)}
      </g>
      <g stroke="#e879f9" strokeWidth="1.6" opacity=".85" className="zc-grid">
        <line x1="0" y1="120" x2="800" y2="120" /><line x1="0" y1="134" x2="800" y2="134" /><line x1="0" y1="154" x2="800" y2="154" /><line x1="0" y1="182" x2="800" y2="182" />
      </g>
    </svg>
  );
}

function Aurora() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="zc-au-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020617" /><stop offset="1" stopColor="#0b1e3a" />
        </linearGradient>
        <linearGradient id="zc-au-a" x1="0" x2="1">
          <stop offset="0" stopColor="#2dd4bf" stopOpacity="0" /><stop offset=".3" stopColor="#2dd4bf" stopOpacity=".8" />
          <stop offset=".6" stopColor="#a78bfa" stopOpacity=".75" /><stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="zc-au-b" x1="0" x2="1">
          <stop offset="0" stopColor="#4ade80" stopOpacity="0" /><stop offset=".4" stopColor="#4ade80" stopOpacity=".6" />
          <stop offset=".75" stopColor="#e879f9" stopOpacity=".5" /><stop offset="1" stopColor="#e879f9" stopOpacity="0" />
        </linearGradient>
        <filter id="zc-au-blur"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <rect width="800" height="200" fill="url(#zc-au-sky)" />
      <Stars seed={5} count={22} />
      <g filter="url(#zc-au-blur)">
        <path d="M-50 90 C150 20 300 120 450 50 S700 10 850 70 L850 110 C700 60 560 150 420 100 S150 60 -50 130 Z" fill="url(#zc-au-a)" className="zc-aurora" />
        <path d="M-50 60 C120 110 280 20 460 80 S720 120 850 40 L850 80 C700 150 520 60 380 110 S100 100 -50 100 Z" fill="url(#zc-au-b)" className="zc-aurora" style={{ animationDuration: "11s", animationDirection: "reverse" }} />
      </g>
      <path d="M0 170 L70 140 L130 158 L200 128 L270 156 L340 134 L420 160 L500 132 L580 158 L660 136 L740 156 L800 140 V200 H0 Z" fill="#030712" />
      <g fill="#030712">
        {[90, 110, 250, 470, 490, 690, 710].map((x, i) => <polygon key={x} points={`${x - 9},176 ${x},${142 - (i % 2) * 10} ${x + 9},176`} />)}
      </g>
    </svg>
  );
}

function NightCity() {
  const buildings = [
    [0, 110, 60], [56, 84, 44], [98, 124, 52], [148, 70, 40], [186, 100, 58], [242, 48, 44], [284, 112, 52],
    [334, 80, 50], [382, 60, 36], [416, 104, 60], [474, 76, 44], [516, 118, 50], [564, 56, 40], [602, 96, 56],
    [656, 72, 46], [700, 110, 50], [748, 88, 52],
  ];
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="zc-city-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0630" /><stop offset=".7" stopColor="#3b0d5c" /><stop offset="1" stopColor="#ff3d9a" />
        </linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-city-sky)" />
      <Stars seed={2} count={16} />
      <circle cx="660" cy="46" r="24" fill="#ffe9f6" opacity=".9" />
      <g fill="#120726">{buildings.map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height={200 - y} />)}</g>
      {buildings.map(([x, y, w], b) => (
        <g key={x} fill={b % 3 === 0 ? "#22d3ee" : "#ffd23f"} className="zc-flicker" style={{ animationDelay: `${(b % 5) * 0.6}s`, animationDuration: `${2 + (b % 4) * 0.7}s` }}>
          {Array.from({ length: Math.floor((200 - y) / 26) }, (_, row) => (row + b) % 2 === 0 && (
            <rect key={row} x={x + 8 + ((row * 13) % Math.max(8, w - 20))} y={y + 12 + row * 24} width="6" height="8" />
          ))}
        </g>
      ))}
      <text x="263" y="36" fill="#ff5fc8" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="15" textAnchor="middle" className="zc-flicker">zaGRAj</text>
    </svg>
  );
}

function Wheel() {
  const colors = ["#8b5cf6", "#ec4899", "#22d3ee", "#f59e0b", "#10b981", "#e11d48", "#3b82f6", "#a855f7", "#f97316", "#06b6d4", "#facc15", "#7c3aed"];
  const r = 150;
  const slices = colors.map((c, i) => {
    const a0 = (i / colors.length) * Math.PI * 2;
    const a1 = ((i + 1) / colors.length) * Math.PI * 2;
    const p = (a: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
    return <path key={i} d={`M0 0 L${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} Z`} fill={c} stroke="#120a25" strokeWidth="3" />;
  });
  const tiles = ["G", "", "A", "", "M", "Y"];
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <radialGradient id="zc-wh-bg" cx=".75" cy=".5" r=".7"><stop offset="0" stopColor="#43157a" /><stop offset="1" stopColor="#120a25" /></radialGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-wh-bg)" />
      <g transform="translate(620 100)">
        <g className="zc-spin">{slices}</g>
        <circle r="30" fill="#120a25" stroke="#ffd23f" strokeWidth="6" />
      </g>
      <path d="M606 -2 H634 L620 22 Z" fill="#ffd23f" stroke="#fff" strokeWidth="3" />
      <g fontFamily="Arial, sans-serif" fontWeight="900" textAnchor="middle">
        {tiles.map((letter, i) => (
          <g key={i} transform={`translate(${70 + i * 56} 74)`}>
            <rect width="48" height="58" rx="8" fill={letter ? "#fff" : "#6d28d9"} />
            {letter && <text x="24" y="42" fontSize="34" fill="#6d28d9">{letter}</text>}
          </g>
        ))}
      </g>
    </svg>
  );
}

function Cosmos() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <radialGradient id="zc-cos" cx=".35" cy=".45" r=".75"><stop offset="0" stopColor="#7c3aed" /><stop offset=".5" stopColor="#2a0f5c" /><stop offset="1" stopColor="#050318" /></radialGradient>
        <linearGradient id="zc-cos-ring" x1="0" x2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#e879f9" /></linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-cos)" />
      <Stars seed={7} count={34} />
      <path d="M40 30 L120 62" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" className="zc-shoot" />
      <g transform="translate(610 104)">
        <circle r="48" fill="#a855f7" />
        <circle r="48" fill="url(#zc-cos)" opacity=".35" />
        <ellipse rx="84" ry="17" fill="none" stroke="url(#zc-cos-ring)" strokeWidth="6" transform="rotate(-14)" />
      </g>
      <g className="zc-float">
        <g transform="translate(200 40) scale(.5)">
          <path d="M30 140 C30 70 70 40 115 40 C160 40 200 70 200 140 C200 200 165 228 115 228 C65 228 30 200 30 140 Z" fill="#7c3aed" />
          <path d="M52 120 C56 80 82 58 115 56" stroke="#c4b5fd" strokeWidth="8" fill="none" strokeLinecap="round" opacity=".6" />
          <path d="M66 132 Q85 108 104 132 M126 132 Q145 108 164 132" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M90 172 Q115 206 140 172 Z" fill="#141029" />
          <ellipse cx="62" cy="168" rx="12" ry="7" fill="#fff" opacity=".35" /><ellipse cx="168" cy="168" rx="12" ry="7" fill="#fff" opacity=".35" />
          <circle cx="115" cy="132" r="104" fill="#bae6fd" opacity=".18" stroke="#e0f2fe" strokeWidth="7" />
          <line x1="115" y1="28" x2="115" y2="6" stroke="#e0f2fe" strokeWidth="6" strokeLinecap="round" /><circle cx="115" cy="4" r="9" fill="#22d3ee" />
        </g>
      </g>
    </svg>
  );
}

function Legend() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <radialGradient id="zc-leg" cx=".5" cy="1.15" r=".9"><stop offset="0" stopColor="#f59e0b" /><stop offset=".45" stopColor="#78350f" /><stop offset="1" stopColor="#1c0a02" /></radialGradient>
        <linearGradient id="zc-crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-leg)" />
      <g fill="#ffd23f">
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={(i * 47 + 20) % 800} cy={200} r={1.6 + (i % 3)} className="zc-rise" style={{ animationDelay: `${(i % 6) * 0.7}s`, animationDuration: `${3.5 + (i % 4) * 0.6}s` }} />
        ))}
      </g>
      <g transform="translate(400 122)"><g className="zc-float">
        <path d="M-90 22 L-102 -44 L-56 -10 L0 -64 L56 -10 L102 -44 L90 22 Z" fill="url(#zc-crown)" stroke="#fff7d1" strokeWidth="5" strokeLinejoin="round" />
        <rect x="-92" y="22" width="184" height="22" rx="8" fill="#f59e0b" stroke="#fff7d1" strokeWidth="3" />
        <circle cy="-14" r="11" fill="#e879f9" /><circle cx="-56" cy="4" r="8" fill="#22d3ee" /><circle cx="56" cy="4" r="8" fill="#22d3ee" />
        <path d="M120 -60 l4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4 Z" fill="#fff" className="zc-twinkle" />
        <path d="M-128 -30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#fff" className="zc-twinkle" style={{ animationDelay: ".8s" }} />
      </g></g>
    </svg>
  );
}

const CREW = [
  { x: 120, y: 74, scale: 0.42, body: "#f59e0b", delay: "0s" },
  { x: 222, y: 58, scale: 0.48, body: "#0ea5e9", delay: ".7s" },
  { x: 482, y: 58, scale: 0.48, body: "#ec4899", delay: "1.1s" },
  { x: 592, y: 74, scale: 0.42, body: "#22c55e", delay: ".4s" },
  { x: 336, y: 34, scale: 0.58, body: "#7c3aed", delay: ".2s" },
];

function Crew() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <radialGradient id="zc-crew" cx=".5" cy="1.1" r=".95"><stop offset="0" stopColor="#f472b6" /><stop offset=".5" stopColor="#6d28d9" /><stop offset="1" stopColor="#1e0b45" /></radialGradient>
      </defs>
      <rect width="800" height="200" fill="url(#zc-crew)" />
      <path d="M0 8 Q200 58 400 14 T800 8" fill="none" stroke="#1e0b45" strokeWidth="3" />
      {[[60, 22], [140, 33], [225, 36], [310, 29], [490, 2], [575, -1], [660, 1], [740, 6]].map(([x, y], i) => (
        <circle key={x} cx={x} cy={y + 10} r="7" fill={["#fde047", "#22d3ee", "#fb7185", "#86efac"][i % 4]} className="zc-twinkle" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
      <g>
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={(i * 53 + 18) % 800} y={200} width="7" height="11" rx="2" fill={["#fde047", "#22d3ee", "#fb7185", "#fff"][i % 4]} className="zc-rise" style={{ animationDelay: `${(i % 8) * 0.5}s` }} />
        ))}
      </g>
      {CREW.map(({ x, y, scale, body, delay }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g className="zc-float" style={{ animationDelay: delay }}>
            <path d="M34 150 L2 92 M196 150 L228 92" stroke={body} strokeWidth="22" strokeLinecap="round" />
            <path d="M30 140 C30 70 70 40 115 40 C160 40 200 70 200 140 C200 200 165 228 115 228 C65 228 30 200 30 140 Z" fill={body} stroke="#1e0b45" strokeWidth="6" />
            <path d="M52 120 C56 80 82 58 115 56" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" opacity=".45" />
            <path d="M66 132 Q85 108 104 132 M126 132 Q145 108 164 132" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path d="M90 172 Q115 206 140 172 Z" fill="#141029" />
            <path d="M84 48 L118 -14 L146 48 Q115 32 84 48 Z" fill="#fde047" stroke="#1e0b45" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="118" cy="-14" r="10" fill="#fff" />
          </g>
        </g>
      ))}
    </svg>
  );
}

const SCENES: Record<string, () => ReactElement> = {
  "cover-neon": NeonSign,
  "cover-ocean": OceanWaves,
  "cover-sunset": Holiday,
  "cover-retro": Retro80s,
  "cover-aurora": Aurora,
  "cover-night": NightCity,
  "cover-wheel": Wheel,
  "cover-cosmos": Cosmos,
  "cover-legend": Legend,
  "cover-crew": Crew,
};

export function hasCoverScene(id: string | null | undefined) {
  return Boolean(id && SCENES[id]);
}

/** Warstwa z ilustracją okładki. Kładź ją jako pierwsze dziecko kontenera z `position: relative`. */
export default function CoverScene({ id }: { id: string | null | undefined }) {
  const Scene = id ? SCENES[id] : undefined;
  if (!Scene) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <Scene />
    </div>
  );
}
