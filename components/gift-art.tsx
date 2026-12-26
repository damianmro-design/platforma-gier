import type { ReactElement } from "react";

// Prezenty jako naklejki w stylu zaGRAj (zamiast emotek). Rysunki 120x120 z białym obrysem.

const W = "#fff";

const ART: Record<string, () => ReactElement> = {
  "gift-coffee": () => (
    <>
      <path d="M42 22 q-6 -8 0 -14 M60 22 q-6 -8 0 -14 M78 22 q-6 -8 0 -14" stroke="#c4b5fd" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M24 34 H92 V86 Q92 104 74 104 H42 Q24 104 24 86 Z" fill="#7c3aed" stroke={W} strokeWidth="5" />
      <path d="M92 46 Q110 46 110 62 Q110 78 92 78" fill="none" stroke={W} strokeWidth="8" />
      <path d="M42 62 q7 -8 14 0 M64 62 q7 -8 14 0" stroke={W} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M50 76 q10 12 20 0 Z" fill="#141029" />
    </>
  ),
  "gift-pizza": () => (
    <>
      <path d="M60 108 L16 22 Q60 6 104 22 Z" fill="#fbbf24" stroke={W} strokeWidth="5" strokeLinejoin="round" />
      <path d="M16 22 Q60 6 104 22 L98 34 Q60 20 22 34 Z" fill="#b45309" />
      <circle cx="50" cy="46" r="8" fill="#e11d48" /><circle cx="72" cy="56" r="8" fill="#e11d48" /><circle cx="58" cy="78" r="7" fill="#e11d48" />
      <path d="M40 62 q3 10 0 18" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  "gift-rose": () => (
    <>
      <path d="M60 60 C58 80 60 96 62 112" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M61 88 C74 78 88 82 92 90 C80 96 70 94 61 90 Z" fill="#22c55e" stroke={W} strokeWidth="3" />
      <path d="M60 64 C36 64 28 44 34 28 C44 34 50 30 60 18 C70 30 76 34 86 28 C92 44 84 64 60 64 Z" fill="#ec4899" stroke={W} strokeWidth="5" strokeLinejoin="round" />
      <path d="M48 40 C54 50 66 50 72 40" stroke="#9d174d" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M96 16 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#fde68a" />
    </>
  ),
  "gift-pad": () => (
    <>
      <path d="M22 46 Q24 34 38 34 H82 Q96 34 98 46 L106 82 Q108 96 96 96 Q88 96 80 84 L74 76 H46 L40 84 Q32 96 24 96 Q12 96 14 82 Z" fill="#1e1b4b" stroke={W} strokeWidth="5" strokeLinejoin="round" />
      <path d="M36 52 V68 M28 60 H44" stroke="#22d3ee" strokeWidth="6" strokeLinecap="round" />
      <circle cx="80" cy="54" r="5" fill="#ec4899" /><circle cx="90" cy="64" r="5" fill="#facc15" /><circle cx="70" cy="64" r="5" fill="#4ade80" /><circle cx="80" cy="74" r="5" fill="#a78bfa" />
    </>
  ),
  "gift-wheel": () => (
    <>
      <g transform="translate(60 62)">
        <circle r="46" fill={W} />
        <path d="M0 0 L0 -42 A42 42 0 0 1 36.4 -21 Z" fill="#8b5cf6" /><path d="M0 0 L36.4 -21 A42 42 0 0 1 36.4 21 Z" fill="#ec4899" />
        <path d="M0 0 L36.4 21 A42 42 0 0 1 0 42 Z" fill="#22d3ee" /><path d="M0 0 L0 42 A42 42 0 0 1 -36.4 21 Z" fill="#f59e0b" />
        <path d="M0 0 L-36.4 21 A42 42 0 0 1 -36.4 -21 Z" fill="#10b981" /><path d="M0 0 L-36.4 -21 A42 42 0 0 1 0 -42 Z" fill="#e11d48" />
        <circle r="11" fill="#120a25" stroke="#ffd23f" strokeWidth="4" />
      </g>
      <path d="M52 6 H68 L60 22 Z" fill="#ffd23f" stroke={W} strokeWidth="3" />
    </>
  ),
  "gift-cake": () => (
    <>
      <path d="M60 10 q6 8 0 14 q-6 -6 0 -14 Z" fill="#fbbf24" />
      <rect x="57" y="24" width="6" height="16" rx="2" fill="#f472b6" />
      <rect x="22" y="40" width="76" height="28" rx="10" fill="#f9a8d4" stroke={W} strokeWidth="5" />
      <rect x="14" y="66" width="92" height="38" rx="10" fill="#7c3aed" stroke={W} strokeWidth="5" />
      <path d="M22 68 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 12 0" fill="#f9a8d4" />
      <circle cx="60" cy="88" r="10" fill="#facc15" stroke="#b45309" strokeWidth="2" />
      <text x="60" y="93" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#92400e">Ż</text>
    </>
  ),
  "gift-magnifier": () => (
    <>
      <circle cx="50" cy="48" r="32" fill="#7dd3fc" fillOpacity=".35" stroke="#fbbf24" strokeWidth="10" />
      <circle cx="50" cy="48" r="32" fill="none" stroke={W} strokeWidth="3" />
      <path d="M74 72 L104 102" stroke="#7c2d12" strokeWidth="14" strokeLinecap="round" />
      <path d="M38 36 q8 -8 18 -6" stroke={W} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  "gift-bear": () => (
    <>
      <circle cx="34" cy="30" r="13" fill="#b45309" stroke={W} strokeWidth="5" /><circle cx="86" cy="30" r="13" fill="#b45309" stroke={W} strokeWidth="5" />
      <ellipse cx="60" cy="86" rx="32" ry="26" fill="#b45309" stroke={W} strokeWidth="5" />
      <circle cx="60" cy="48" r="30" fill="#d97706" stroke={W} strokeWidth="5" />
      <ellipse cx="60" cy="58" rx="13" ry="10" fill="#fde68a" />
      <circle cx="49" cy="44" r="4" fill="#141029" /><circle cx="71" cy="44" r="4" fill="#141029" /><circle cx="60" cy="54" r="4" fill="#141029" />
      <path d="M44 74 L60 82 L44 90 Z M76 74 L60 82 L76 90 Z" fill="#e879f9" /><circle cx="60" cy="82" r="4" fill="#22d3ee" />
    </>
  ),
  "gift-cup": () => (
    <>
      <path d="M34 14 H86 V44 Q86 70 60 74 Q34 70 34 44 Z" fill="#facc15" stroke={W} strokeWidth="5" />
      <path d="M34 22 Q14 22 16 40 Q18 56 36 54 M86 22 Q106 22 104 40 Q102 56 84 54" fill="none" stroke="#facc15" strokeWidth="7" />
      <rect x="52" y="74" width="16" height="16" fill="#f59e0b" />
      <rect x="34" y="90" width="52" height="16" rx="5" fill="#7c3aed" stroke={W} strokeWidth="4" />
      <path d="M60 28 l5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2 Z" fill={W} />
    </>
  ),
  "gift-briefcase": () => (
    <>
      <path d="M44 30 V20 H76 V30" fill="none" stroke={W} strokeWidth="7" />
      <rect x="14" y="30" width="92" height="66" rx="10" fill="#111827" stroke={W} strokeWidth="5" />
      <rect x="14" y="56" width="92" height="8" fill="#fbbf24" />
      <text x="60" y="90" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#fbbf24">1 MLN</text>
    </>
  ),
  "gift-diamond": () => (
    <>
      <defs>
        <linearGradient id="zg-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a5f3fc" /><stop offset=".5" stopColor="#c084fc" /><stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <path d="M30 30 H90 L108 52 L60 108 L12 52 Z" fill="url(#zg-gem)" stroke={W} strokeWidth="5" strokeLinejoin="round" />
      <path d="M12 52 H108 M30 30 L46 52 L60 30 L74 52 L90 30 M46 52 L60 108 L74 52" stroke={W} strokeWidth="3" fill="none" strokeOpacity=".8" />
      <path d="M96 14 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill={W} className="zc-twinkle" />
    </>
  ),
};

export default function GiftArt({ id, size = 64, className = "" }: { id: string; size?: number; className?: string }) {
  const Art = ART[id];
  if (!Art) return <span aria-hidden="true" style={{ fontSize: size * 0.6 }}>🎁</span>;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={className}
      style={{ width: size, height: size, display: "inline-block", filter: "drop-shadow(0 8px 14px rgba(0,0,0,.45))" }}>
      <Art />
    </svg>
  );
}
