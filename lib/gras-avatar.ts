// „Mój Graś”: awatar składany z części. Zapisywany jako tekst „gras:...” w polu awatara profilu.
// Rysunek w układzie Grasia (0 0 230 250), tak jak components/gras.tsx.

export type Unlock = { kind: "free" } | { kind: "level"; level: number } | { kind: "shop"; price: number } | { kind: "special"; how: string };
export type GrasPart = { id: string; name: string; unlock?: Unlock };
export type GrasConfig = {
  color: string; hair: string; hairc: string; eyes: string; mouth: string; beard: string;
  face: string; earrings: string; hat: string; glasses: string; outfit: string; item: string; bg: string;
};

const lvl = (level: number): Unlock => ({ kind: "level", level });
const shop = (price: number): Unlock => ({ kind: "shop", price });
const special = (how: string): Unlock => ({ kind: "special", how });

export const GRAS_COLORS: (GrasPart & { c: string; l: string; t: string })[] = [
  { id: "violet", name: "Fiolet", c: "#7c3aed", l: "#c4b5fd", t: "#22d3ee" },
  { id: "mint", name: "Mięta", c: "#10b981", l: "#a7f3d0", t: "#fde047" },
  { id: "sky", name: "Niebo", c: "#0ea5e9", l: "#bae6fd", t: "#f472b6" },
  { id: "coral", name: "Koral", c: "#f43f5e", l: "#fecdd3", t: "#fde047" },
  { id: "sun", name: "Słońce", c: "#f59e0b", l: "#fde68a", t: "#7c3aed", unlock: lvl(3) },
  { id: "night", name: "Noc", c: "#334155", l: "#94a3b8", t: "#22d3ee", unlock: lvl(5) },
  { id: "candy", name: "Cukierek", c: "#ec4899", l: "#fbcfe8", t: "#22d3ee", unlock: shop(100) },
  { id: "gold", name: "Złoto", c: "#ca8a04", l: "#fef08a", t: "#fff7cc", unlock: special("Podium tygodnia") },
  { id: "galaxy", name: "Galaktyka", c: "url(#GX)", l: "#c4b5fd", t: "#f0abfc", unlock: special("Seria 30 dni w Hasełku") },
];
export const GRAS_HAIRS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "long", name: "Długie" }, { id: "bob", name: "Boba" }, { id: "pigtails", name: "Kucyki" },
  { id: "bun", name: "Kok" }, { id: "spiky", name: "Nastroszone" }, { id: "braid", name: "Warkocz", unlock: lvl(3) },
  { id: "curls", name: "Loki", unlock: lvl(4) }, { id: "mohawk", name: "Irokez", unlock: shop(150) },
];
export const GRAS_HAIR_COLORS: { id: string; name: string; hex: string }[] = [
  { id: "1f1726", name: "Czarne", hex: "#1f1726" }, { id: "6b3a1f", name: "Brąz", hex: "#6b3a1f" }, { id: "e8b949", name: "Blond", hex: "#e8b949" },
  { id: "c2410c", name: "Rude", hex: "#c2410c" }, { id: "f472b6", name: "Róż", hex: "#f472b6" }, { id: "38bdf8", name: "Niebieskie", hex: "#38bdf8" },
  { id: "e5e7eb", name: "Siwe", hex: "#e5e7eb" },
];
export const GRAS_EYES: GrasPart[] = [
  { id: "classic", name: "Klasyczne" }, { id: "happy", name: "Wesołe" }, { id: "wink", name: "Oczko" }, { id: "sleepy", name: "Zaspane" },
  { id: "lashes", name: "Z rzęsami" }, { id: "big", name: "Wielkie", unlock: lvl(4) }, { id: "stars", name: "Gwiazdki", unlock: shop(120) },
  { id: "hearts", name: "Serduszka", unlock: shop(120) }, { id: "laser", name: "Neon", unlock: special("Seria 7 dni w Hasełku") },
];
export const GRAS_MOUTHS: GrasPart[] = [
  { id: "smile", name: "Uśmiech" }, { id: "grin", name: "Szeroki" }, { id: "tongue", name: "Język" }, { id: "o", name: "Ojej" },
  { id: "lips", name: "Szminka" }, { id: "tooth", name: "Ząbek", unlock: lvl(3) },
];
export const GRAS_BEARDS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "stache", name: "Wąsik" }, { id: "curled", name: "Wąsy podkręcone", unlock: lvl(2) },
  { id: "stubble", name: "Zarost" }, { id: "goatee", name: "Bródka" }, { id: "full", name: "Broda", unlock: lvl(4) },
];
export const GRAS_FACES: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "freckles", name: "Piegi" }, { id: "blush", name: "Rumieńce" },
  { id: "hearts", name: "Serduszka", unlock: lvl(3) }, { id: "star", name: "Gwiazdka", unlock: shop(80) },
];
export const GRAS_EARRINGS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "studs", name: "Wkrętki" }, { id: "hoops", name: "Koła" }, { id: "pearls", name: "Perły", unlock: lvl(3) },
  { id: "stars", name: "Gwiazdki", unlock: shop(100) }, { id: "dice", name: "Kostki", unlock: special("Odznaka: Wszystkiego po trochu") },
];
export const GRAS_HATS: GrasPart[] = [
  { id: "antenna", name: "Antenka" }, { id: "cap", name: "Czapka" }, { id: "beanie", name: "Zimowa" }, { id: "bowhead", name: "Kokarda" },
  { id: "party", name: "Imprezowa", unlock: lvl(2) }, { id: "wreath", name: "Wianek", unlock: lvl(2) }, { id: "headphones", name: "Słuchawki", unlock: lvl(6) },
  { id: "cowboy", name: "Kowboj", unlock: shop(200) }, { id: "tophat", name: "Cylinder", unlock: shop(250) }, { id: "tiara", name: "Diadem", unlock: shop(250) },
  { id: "detective", name: "Detektyw", unlock: special("Odznaka: Śledczy") }, { id: "crown", name: "Korona", unlock: special("Podium tygodnia") },
  { id: "none", name: "Bez" },
];
export const GRAS_GLASSES: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "round", name: "Okrągłe" }, { id: "shades", name: "Przeciwsłoneczne", unlock: lvl(4) },
  { id: "star", name: "Gwiazdy", unlock: shop(150) }, { id: "mask", name: "Maska", unlock: special("Odznaka: Nie do rozszyfrowania") },
  { id: "monocle", name: "Monokl", unlock: special("Polowanie: Mam Milion!") },
];
export const GRAS_OUTFITS: GrasPart[] = [
  { id: "bow", name: "Mucha" }, { id: "tie", name: "Krawat" }, { id: "scarf", name: "Szalik" }, { id: "none", name: "Bez" },
  { id: "bandana", name: "Apaszka", unlock: lvl(3) }, { id: "chain", name: "Złoty łańcuch", unlock: shop(300) }, { id: "medal", name: "Medal", unlock: special("Podium tygodnia") },
];
export const GRAS_ITEMS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "mic", name: "Mikrofon" }, { id: "dice", name: "Kostka" }, { id: "balloon", name: "Balon", unlock: lvl(2) },
  { id: "mug", name: "Kubek", unlock: shop(80) }, { id: "flag", name: "Flaga", unlock: shop(100) },
  { id: "magnifier", name: "Lupa", unlock: special("Odznaka: Dobry trop") }, { id: "case", name: "Walizka", unlock: special("Polowanie: Pierwsze Polowanie") },
];
export const GRAS_BGS: (GrasPart & { a: string; b: string })[] = [
  { id: "party", name: "Impreza", a: "#7c3aed", b: "#db2777" }, { id: "night", name: "Noc", a: "#1e1b4b", b: "#050713" },
  { id: "sea", name: "Morze", a: "#0e7490", b: "#1e3a8a" }, { id: "mint", name: "Mięta", a: "#059669", b: "#0f172a" },
  { id: "sunset", name: "Zachód", a: "#f97316", b: "#7c3aed", unlock: lvl(4) }, { id: "gold", name: "Złoto", a: "#ca8a04", b: "#422006", unlock: special("Podium tygodnia") },
];

export const GRAS_CATEGORIES = [
  { key: "color", name: "Kolor", parts: GRAS_COLORS },
  { key: "hair", name: "Włosy", parts: GRAS_HAIRS },
  { key: "eyes", name: "Oczy", parts: GRAS_EYES },
  { key: "mouth", name: "Buzia", parts: GRAS_MOUTHS },
  { key: "beard", name: "Zarost", parts: GRAS_BEARDS },
  { key: "face", name: "Twarz", parts: GRAS_FACES },
  { key: "earrings", name: "Kolczyki", parts: GRAS_EARRINGS },
  { key: "hat", name: "Na głowę", parts: GRAS_HATS },
  { key: "glasses", name: "Okulary", parts: GRAS_GLASSES },
  { key: "outfit", name: "Strój", parts: GRAS_OUTFITS },
  { key: "item", name: "W ręce", parts: GRAS_ITEMS },
  { key: "bg", name: "Tło", parts: GRAS_BGS },
] as const satisfies readonly { key: Exclude<keyof GrasConfig, "hairc">; name: string; parts: readonly GrasPart[] }[];

const ORDER: (keyof GrasConfig)[] = ["color", "hair", "hairc", "eyes", "mouth", "beard", "face", "earrings", "hat", "glasses", "outfit", "item", "bg"];

export const DEFAULT_GRAS: GrasConfig = {
  color: "violet", hair: "none", hairc: "6b3a1f", eyes: "classic", mouth: "smile", beard: "none", face: "none",
  earrings: "none", hat: "antenna", glasses: "none", outfit: "bow", item: "mic", bg: "party",
};

export function isGrasAvatar(id: string | null | undefined): id is string {
  return typeof id === "string" && id.startsWith("gras:");
}

export function encodeGras(c: GrasConfig) {
  return "gras:" + ORDER.map((k) => c[k]).join(".");
}

export function decodeGras(id: string | null | undefined): GrasConfig | null {
  if (!isGrasAvatar(id)) return null;
  const parts = id.slice(5).split(".");
  const out = { ...DEFAULT_GRAS };
  ORDER.forEach((k, i) => {
    const v = parts[i];
    if (!v) return;
    if (k === "hairc") {
      if (GRAS_HAIR_COLORS.some((h) => h.id === v)) out.hairc = v;
      return;
    }
    const cat = GRAS_CATEGORIES.find((x) => x.key === k);
    if (cat && (cat.parts as readonly GrasPart[]).some((p) => p.id === v)) out[k] = v;
  });
  return out;
}

/** Najwyższy poziom potrzebny do elementów; null, gdy jest element ze sklepu lub wyjątkowy (jeszcze niedostępne). */
export function grasRequiredLevel(c: GrasConfig): number | null {
  let need = 1;
  for (const cat of GRAS_CATEGORIES) {
    const part = (cat.parts as readonly GrasPart[]).find((p) => p.id === c[cat.key]);
    const u = part?.unlock;
    if (!u || u.kind === "free") continue;
    if (u.kind === "level") need = Math.max(need, u.level);
    else return null;
  }
  return need;
}

export function unlockLabel(u?: Unlock) {
  if (!u || u.kind === "free") return "Za darmo";
  if (u.kind === "level") return `Poziom ${u.level}`;
  if (u.kind === "shop") return `Sklep · ${u.price} Ż`;
  return `★ ${u.how}`;
}

export function isPartUnlocked(u: Unlock | undefined, level: number) {
  if (!u || u.kind === "free") return true;
  if (u.kind === "level") return level >= u.level;
  return false;
}

const INK = "#141029";
type Mood = "idle" | "happy" | "sad" | "tense";

function eyes(id: string, mood: Mood, body: string) {
  if (mood === "happy" || id === "happy") return `<path d="M66 132 Q85 108 104 132 M126 132 Q145 108 164 132" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  const whites = `<ellipse cx="85" cy="128" rx="22" ry="26" fill="#fff"/><ellipse cx="145" cy="128" rx="22" ry="26" fill="#fff"/>`;
  const sad = mood === "sad" ? `<path d="M64 96 L102 106 M166 96 L128 106" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` : "";
  const p = mood === "tense" ? 7 : 11;
  const pupils = `<circle cx="90" cy="134" r="${p}" fill="${INK}"/><circle cx="150" cy="134" r="${p}" fill="${INK}"/><circle cx="94" cy="129" r="4" fill="#fff"/><circle cx="154" cy="129" r="4" fill="#fff"/>`;
  switch (id) {
    case "wink":
      return `<path d="M66 130 Q85 118 104 130" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="145" cy="128" rx="22" ry="26" fill="#fff"/><circle cx="150" cy="134" r="${p}" fill="${INK}"/><circle cx="154" cy="129" r="4" fill="#fff"/>` + sad;
    case "sleepy":
      return whites + `<circle cx="90" cy="138" r="${p}" fill="${INK}"/><circle cx="150" cy="138" r="${p}" fill="${INK}"/><path d="M61 124 Q85 98 109 124 Z M121 124 Q145 98 169 124 Z" fill="${body}"/><path d="M63 124 H107 M123 124 H167" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` + sad;
    case "lashes":
      return whites + pupils + `<path d="M64 112 l-8 -8 M70 105 l-5 -10 M78 102 l-2 -10 M166 112 l8 -8 M160 105 l5 -10 M152 102 l2 -10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` + sad;
    case "big":
      return `<ellipse cx="85" cy="126" rx="26" ry="30" fill="#fff"/><ellipse cx="145" cy="126" rx="26" ry="30" fill="#fff"/><circle cx="88" cy="132" r="17" fill="${INK}"/><circle cx="148" cy="132" r="17" fill="${INK}"/><circle cx="94" cy="124" r="6" fill="#fff"/><circle cx="154" cy="124" r="6" fill="#fff"/><circle cx="82" cy="140" r="3" fill="#fff"/><circle cx="142" cy="140" r="3" fill="#fff"/>` + sad;
    case "stars": {
      const s = (x: number, y: number) => `<path d="M${x} ${y - 14} l4 9 10 1 -8 7 3 10 -9 -5 -9 5 3 -10 -8 -7 10 -1z" fill="#facc15"/>`;
      return whites + s(88, 134) + s(148, 134) + sad;
    }
    case "hearts": {
      const h = (x: number, y: number) => `<path d="M${x} ${y + 10} c-14 -9 -14 -20 -7 -22 c4 -1 7 1 7 4 c0 -3 3 -5 7 -4 c7 2 7 13 -7 22z" fill="#f43f5e"/>`;
      return whites + h(88, 124) + h(148, 124) + sad;
    }
    case "laser":
      return `<rect x="60" y="116" width="110" height="24" rx="12" fill="#0b0a1c"/><rect x="66" y="122" width="98" height="12" rx="6" fill="#22d3ee"/><rect x="66" y="122" width="98" height="5" rx="2.5" fill="#cffafe" opacity=".8"/>`;
    default:
      return whites + pupils + sad;
  }
}

function mouth(id: string, mood: Mood) {
  if (mood === "sad") return `<path d="M94 190 Q115 172 136 190" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (mood === "tense" || id === "o") return `<ellipse cx="115" cy="184" rx="9" ry="11" fill="${INK}"/>`;
  if (id === "grin" || mood === "happy") return `<path d="M88 170 Q115 208 142 170 Z" fill="${INK}"/><path d="M98 184 Q115 196 132 184 Q115 204 98 184Z" fill="#f472b6"/>`;
  if (id === "tongue") return `<path d="M92 174 Q115 196 138 174" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M106 186 q9 18 18 0z" fill="#f472b6" stroke="${INK}" stroke-width="3"/>`;
  if (id === "tooth") return `<path d="M90 172 Q115 200 140 172 Z" fill="${INK}"/><rect x="109" y="172" width="12" height="9" rx="2" fill="#fff"/>`;
  if (id === "lips") return `<path d="M94 176 Q104 168 115 174 Q126 168 136 176 Q126 196 115 196 Q104 196 94 176Z" fill="#e11d48"/><path d="M96 177 Q115 186 134 177" stroke="#9f1239" stroke-width="2.5" fill="none"/>`;
  return `<path d="M92 176 Q115 196 138 176" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
}

function beard(id: string, col: string) {
  switch (id) {
    case "stache": return `<path d="M115 168 c-10 -6 -30 -6 -36 8 c10 -4 22 2 36 0 c14 2 26 -4 36 0 c-6 -14 -26 -14 -36 -8z" fill="${col}"/>`;
    case "curled": return `<path d="M115 170 c-12 -10 -34 -8 -40 2 c-4 6 -12 6 -14 0 c2 12 16 14 24 8 c10 -4 20 -2 30 -4 c10 2 20 0 30 4 c8 6 22 4 24 -8 c-2 6 -10 6 -14 0 c-6 -10 -28 -12 -40 -2z" fill="${col}"/>`;
    case "stubble": return Array.from({ length: 34 }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * (i % 17)) / 16); const r = i < 17 ? 74 : 62; return `<circle cx="${(115 + Math.cos(a) * r).toFixed(1)}" cy="${(150 + Math.sin(a) * r * 0.82).toFixed(1)}" r="2.2" fill="${col}" opacity=".55"/>`; }).join("");
    case "goatee": return `<path d="M100 198 Q115 192 130 198 Q128 222 115 226 Q102 222 100 198Z" fill="${col}"/>`;
    case "full": return `<path d="M44 160 C46 214 84 236 115 236 C146 236 184 214 186 160 C176 188 160 168 140 170 Q115 164 90 170 C70 168 54 188 44 160Z" fill="${col}"/><path d="M92 176 Q115 196 138 176" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    default: return "";
  }
}

function face(id: string) {
  switch (id) {
    case "freckles": return [[54, 156], [64, 162], [56, 168], [70, 154], [160, 154], [170, 160], [176, 168], [164, 166]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#7c2d12" opacity=".55"/>`).join("");
    case "blush": return `<ellipse cx="62" cy="166" rx="17" ry="10" fill="#fb7185" opacity=".6"/><ellipse cx="168" cy="166" rx="17" ry="10" fill="#fb7185" opacity=".6"/>`;
    case "hearts": return `<path d="M54 162 C54 156 62 156 62 162 C62 156 70 156 70 162 C70 168 62 174 62 174 C62 174 54 168 54 162 Z" fill="#fff" opacity=".8"/><path d="M160 162 C160 156 168 156 168 162 C168 156 176 156 176 162 C176 168 168 174 168 174 C168 174 160 168 160 162 Z" fill="#fff" opacity=".8"/>`;
    case "star": return `<path d="M168 150 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#facc15"/>`;
    default: return "";
  }
}

function earrings(id: string) {
  const at = (f: (x: number, y: number) => string) => f(32, 158) + f(198, 158);
  switch (id) {
    case "studs": return at((x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#e5e7eb" stroke="#fff" stroke-width="1.5"/>`);
    case "hoops": return at((x, y) => `<circle cx="${x}" cy="${y + 10}" r="11" fill="none" stroke="#facc15" stroke-width="4"/>`);
    case "pearls": return at((x, y) => `<path d="M${x} ${y - 2} v8" stroke="#e5e7eb" stroke-width="2"/><circle cx="${x}" cy="${y + 12}" r="7" fill="#f8fafc"/><circle cx="${x - 2}" cy="${y + 10}" r="2" fill="#fff"/>`);
    case "stars": return at((x, y) => `<path d="M${x} ${y} l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#f472b6"/>`);
    case "dice": return at((x, y) => `<path d="M${x} ${y - 2} v5" stroke="#e5e7eb" stroke-width="2"/><rect x="${x - 7}" y="${y + 3}" width="14" height="14" rx="3" fill="#fff"/><circle cx="${x - 3}" cy="${y + 7}" r="1.6" fill="${INK}"/><circle cx="${x + 3}" cy="${y + 13}" r="1.6" fill="${INK}"/>`);
    default: return "";
  }
}

function hairPart(id: string, col: string, layer: "back" | "front") {
  if (layer === "back") {
    switch (id) {
      case "long": return `<path d="M26 150 C18 68 62 28 115 28 C168 28 212 68 204 150 L212 214 C196 220 186 208 182 196 L48 196 C44 208 34 220 18 214 Z" fill="${col}"/>`;
      case "bob": return `<path d="M24 150 C18 70 62 30 115 30 C168 30 212 70 206 150 L208 176 C196 182 186 176 182 168 L48 168 C44 176 34 182 22 176 Z" fill="${col}"/>`;
      case "braid": return `<path d="M28 150 C20 70 62 30 115 30 C168 30 210 70 202 150 Z" fill="${col}"/>`;
      case "pigtails": return `<path d="M30 140 C26 70 64 32 115 32 C166 32 204 70 200 140 Z" fill="${col}"/><ellipse cx="18" cy="118" rx="20" ry="34" fill="${col}" transform="rotate(18 18 118)"/><ellipse cx="212" cy="118" rx="20" ry="34" fill="${col}" transform="rotate(-18 212 118)"/><circle cx="34" cy="90" r="7" fill="#ec4899"/><circle cx="196" cy="90" r="7" fill="#ec4899"/>`;
      case "bun": return `<circle cx="115" cy="26" r="24" fill="${col}"/>`;
      default: return "";
    }
  }
  switch (id) {
    case "long": return `<path d="M42 108 C46 56 88 34 115 34 C142 34 184 56 188 108 C170 86 150 74 134 72 C128 86 110 94 92 94 C80 84 60 90 42 108Z" fill="${col}"/>`;
    case "bob": return `<path d="M40 104 C44 54 86 34 115 34 C144 34 186 54 190 104 C176 92 160 86 144 86 L86 86 C70 86 54 92 40 104Z" fill="${col}"/>`;
    case "braid": return `<path d="M42 104 C46 54 88 34 115 34 C142 34 184 54 188 104 C160 80 130 74 115 76 C100 74 70 80 42 104Z" fill="${col}"/><path d="M176 100 C196 130 192 170 178 206" stroke="${col}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M178 118 l14 8 M184 138 l14 6 M186 158 l-14 6 M182 178 l14 6" stroke="#000" stroke-opacity=".25" stroke-width="4"/><circle cx="178" cy="208" r="7" fill="#ec4899"/>`;
    case "pigtails": return `<path d="M42 100 C48 52 88 34 115 34 C142 34 182 52 188 100 C164 82 140 78 115 80 C90 78 66 82 42 100Z" fill="${col}"/>`;
    case "bun": return `<path d="M44 100 C50 52 88 36 115 36 C142 36 180 52 186 100 C160 74 135 66 115 68 C95 66 70 74 44 100Z" fill="${col}"/>`;
    case "curls": return [[52, 92], [64, 68], [84, 52], [106, 44], [128, 44], [150, 52], [168, 68], [180, 92], [40, 116], [192, 116]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${col}"/>`).join("");
    case "spiky": return `<path d="M48 92 L56 54 L74 76 L84 36 L100 66 L115 26 L130 66 L146 36 L156 76 L174 54 L182 92 C150 76 80 76 48 92Z" fill="${col}"/>`;
    case "mohawk": return `<path d="M100 60 L96 20 L108 36 L115 4 L122 36 L134 20 L130 60 Z" fill="${col}"/>`;
    default: return "";
  }
}

function hat(id: string, light: string, tip: string) {
  switch (id) {
    case "antenna": return `<line x1="115" y1="40" x2="115" y2="14" stroke="${light}" stroke-width="6" stroke-linecap="round"/><circle cx="115" cy="12" r="11" fill="${tip}"/>`;
    case "cap": return `<path d="M56 74 C60 30 170 30 174 74 Z" fill="#ef4444"/><path d="M150 70 C180 66 204 72 214 82 C190 84 168 80 150 78Z" fill="#b91c1c"/><circle cx="115" cy="36" r="6" fill="#fca5a5"/><path d="M80 52 C90 42 108 38 122 40" stroke="#fecaca" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case "beanie": return `<path d="M52 82 C52 26 178 26 178 82 Z" fill="#2563eb"/><rect x="46" y="70" width="138" height="20" rx="10" fill="#1d4ed8"/><path d="M60 72 v16 M76 72 v16 M92 72 v16 M108 72 v16 M124 72 v16 M140 72 v16 M156 72 v16 M172 72 v16" stroke="#93c5fd" stroke-width="3" opacity=".7"/><circle cx="115" cy="22" r="15" fill="#f8fafc"/>`;
    case "bowhead": return `<g transform="rotate(-18 160 52)"><path d="M160 52 L128 34 C122 46 122 60 128 72 Z M160 52 L192 34 C198 46 198 60 192 72 Z" fill="#ec4899"/><circle cx="160" cy="52" r="9" fill="#f9a8d4"/></g>`;
    case "party": return `<path d="M88 52 L115 -6 L142 52 Z" fill="#facc15"/><path d="M96 36 L134 36 M104 20 L126 20" stroke="#ec4899" stroke-width="6"/><circle cx="115" cy="-8" r="9" fill="#22d3ee"/>`;
    case "wreath": return [[62, 78, "#f472b6"], [78, 58, "#facc15"], [98, 46, "#a78bfa"], [115, 42, "#f472b6"], [132, 46, "#22d3ee"], [152, 58, "#facc15"], [168, 78, "#f472b6"]].map(([x, y, c]) => `<ellipse cx="${(x as number) - 7}" cy="${(y as number) + 4}" rx="7" ry="4" fill="#22c55e" transform="rotate(-30 ${x} ${y})"/><circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff7cc"/>`).join("");
    case "headphones": return `<path d="M38 128 C30 40 200 40 192 128" stroke="#18181b" stroke-width="12" fill="none"/><rect x="18" y="108" width="30" height="50" rx="14" fill="#7c3aed"/><rect x="182" y="108" width="30" height="50" rx="14" fill="#7c3aed"/><rect x="24" y="118" width="8" height="30" rx="4" fill="#22d3ee"/><rect x="198" y="118" width="8" height="30" rx="4" fill="#22d3ee"/>`;
    case "detective": return `<path d="M70 62 C72 24 158 24 160 62 Z" fill="#78350f"/><rect x="70" y="50" width="90" height="10" fill="#1c1917"/><ellipse cx="115" cy="62" rx="76" ry="11" fill="#92400e"/>`;
    case "tophat": return `<rect x="78" y="-14" width="74" height="70" rx="6" fill="#18181b"/><rect x="78" y="34" width="74" height="12" fill="#a855f7"/><ellipse cx="115" cy="58" rx="66" ry="10" fill="#18181b"/>`;
    case "cowboy": return `<path d="M84 60 C80 18 150 18 146 60 Z" fill="#b45309"/><path d="M36 58 C60 76 170 76 194 58 C182 76 150 84 115 84 C80 84 48 76 36 58Z" fill="#92400e"/><rect x="84" y="48" width="62" height="8" fill="#451a03"/>`;
    case "tiara": return `<path d="M70 56 Q115 34 160 56" stroke="#e5e7eb" stroke-width="6" fill="none"/><path d="M92 48 L98 30 L104 46 M109 42 L115 16 L121 42 M126 46 L132 30 L138 48" stroke="#e5e7eb" stroke-width="5" fill="none" stroke-linejoin="round"/><circle cx="115" cy="34" r="6" fill="#a78bfa"/>`;
    case "crown": return `<path d="M68 62 L60 18 L90 40 L115 6 L140 40 L170 18 L162 62 Z" fill="#facc15" stroke="#fef08a" stroke-width="3" stroke-linejoin="round"/><circle cx="115" cy="44" r="7" fill="#ec4899"/><circle cx="88" cy="50" r="5" fill="#22d3ee"/><circle cx="142" cy="50" r="5" fill="#22d3ee"/>`;
    default: return "";
  }
}

function glasses(id: string) {
  switch (id) {
    case "round": return `<circle cx="85" cy="128" r="27" fill="#a5f3fc" fill-opacity=".18" stroke="#18181b" stroke-width="6"/><circle cx="145" cy="128" r="27" fill="#a5f3fc" fill-opacity=".18" stroke="#18181b" stroke-width="6"/><path d="M112 126 h6" stroke="#18181b" stroke-width="6"/>`;
    case "shades": return `<rect x="56" y="110" width="56" height="36" rx="13" fill="#020617"/><rect x="118" y="110" width="56" height="36" rx="13" fill="#020617"/><path d="M110 122 h10" stroke="#020617" stroke-width="6"/><path d="M66 118 L84 118 M128 118 L146 118" stroke="#a78bfa" stroke-width="4" stroke-linecap="round"/>`;
    case "star": { const s = (x: number) => `<path d="M${x} 98 l9 19 21 3 -15 15 4 21 -19 -10 -19 10 4 -21 -15 -15 21 -3z" fill="#f472b6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`; return s(85) + s(145) + `<path d="M108 128 h14" stroke="#fff" stroke-width="5"/>`; }
    case "mask": return `<path d="M50 112 C70 100 160 100 180 112 C182 140 160 150 140 146 C128 144 122 136 115 136 C108 136 102 144 90 146 C70 150 48 140 50 112Z" fill="#111827"/><ellipse cx="86" cy="126" rx="14" ry="10" fill="#fff"/><ellipse cx="144" cy="126" rx="14" ry="10" fill="#fff"/><circle cx="89" cy="127" r="6" fill="${INK}"/><circle cx="147" cy="127" r="6" fill="${INK}"/>`;
    case "monocle": return `<circle cx="145" cy="128" r="28" fill="#fef9c3" fill-opacity=".18" stroke="#ca8a04" stroke-width="6"/><path d="M168 146 C178 170 176 196 166 214" stroke="#ca8a04" stroke-width="3" fill="none"/>`;
    default: return "";
  }
}

function outfit(id: string) {
  switch (id) {
    case "bow": return `<path d="M93 198 L115 207 L93 216 Z M137 198 L115 207 L137 216 Z" fill="#e879f9"/><circle cx="115" cy="207" r="6" fill="#22d3ee"/>`;
    case "tie": return `<path d="M106 200 h18 l-4 8 h-10z" fill="#1d4ed8"/><path d="M110 208 h10 l6 26 -11 8 -11 -8z" fill="#2563eb"/><path d="M112 216 l12 6 M110 226 l14 6" stroke="#93c5fd" stroke-width="3"/>`;
    case "scarf": return `<path d="M64 196 C90 214 140 214 166 196 L170 210 C140 228 90 228 60 210 Z" fill="#dc2626"/><path d="M138 212 l8 30 -16 2 -4 -28z" fill="#dc2626"/><path d="M76 204 l2 10 M96 210 l1 10 M118 212 v10 M140 208 l-1 10 M134 226 l14 -2 M136 236 l12 -2" stroke="#fecaca" stroke-width="4"/>`;
    case "bandana": return `<path d="M66 196 C90 210 140 210 164 196 L115 238 Z" fill="#f59e0b"/><circle cx="100" cy="210" r="3" fill="#fff"/><circle cx="125" cy="216" r="3" fill="#fff"/><circle cx="114" cy="226" r="3" fill="#fff"/><circle cx="140" cy="206" r="3" fill="#fff"/>`;
    case "medal": return `<path d="M96 192 L108 222 M134 192 L122 222" stroke="#2563eb" stroke-width="8"/><circle cx="115" cy="226" r="14" fill="#facc15" stroke="#fef08a" stroke-width="3"/><path d="M115 218 l3 6 6 1 -4 4 1 6 -6 -3 -6 3 1 -6 -4 -4 6 -1z" fill="#fff"/>`;
    case "chain": return `<path d="M72 196 C90 222 140 222 158 196" stroke="#facc15" stroke-width="7" fill="none" stroke-dasharray="4 5" stroke-linecap="round"/><circle cx="115" cy="222" r="12" fill="#facc15"/><path d="M110 216 h10 l-10 12 h10" stroke="#713f12" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M113 212 l4 -2" stroke="#713f12" stroke-width="2.4"/>`;
    default: return "";
  }
}

function item(id: string) {
  switch (id) {
    case "mic": return `<rect x="207" y="96" width="14" height="30" rx="4" fill="#27272a"/><circle cx="214" cy="90" r="14" fill="#52525b"/><circle cx="214" cy="90" r="9" fill="#a1a1aa" opacity=".6"/>`;
    case "dice": return `<g transform="rotate(-12 222 92)"><rect x="200" y="70" width="44" height="44" rx="10" fill="#fff"/><circle cx="212" cy="82" r="4" fill="${INK}"/><circle cx="232" cy="82" r="4" fill="${INK}"/><circle cx="222" cy="92" r="4" fill="${INK}"/><circle cx="212" cy="102" r="4" fill="${INK}"/><circle cx="232" cy="102" r="4" fill="${INK}"/></g>`;
    case "balloon": return `<path d="M214 104 C216 70 230 40 230 40" stroke="#e4e4e7" stroke-width="2" fill="none"/><ellipse cx="232" cy="22" rx="22" ry="26" fill="#ec4899"/><path d="M224 10 q4 -8 12 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M228 46 l4 6 4 -6z" fill="#ec4899"/>`;
    case "magnifier": return `<path d="M222 106 l16 18" stroke="#92400e" stroke-width="8" stroke-linecap="round"/><circle cx="212" cy="90" r="18" fill="#1e293b" fill-opacity=".5" stroke="#facc15" stroke-width="6"/>`;
    case "case": return `<rect x="196" y="86" width="44" height="32" rx="5" fill="#d9a835"/><rect x="208" y="80" width="20" height="8" rx="3" fill="none" stroke="#d9a835" stroke-width="4"/><path d="M204 102 h28" stroke="#3f2d06" stroke-width="3"/>`;
    case "mug": return `<rect x="200" y="84" width="32" height="34" rx="7" fill="#7c3aed"/><path d="M232 92 c12 0 12 18 0 18" stroke="#7c3aed" stroke-width="6" fill="none"/><path d="M208 76 q3 -6 0 -12 M218 76 q3 -6 0 -12" stroke="#c4b5fd" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case "flag": return `<path d="M214 118 V40" stroke="#e4e4e7" stroke-width="5" stroke-linecap="round"/><path d="M216 42 h40 l-8 14 8 14 h-40z" fill="#22d3ee"/>`;
    default: return "";
  }
}

const pick = <T extends GrasPart>(list: readonly T[], id: string) => list.find((x) => x.id === id) ?? list[0];

/** Wnętrze SVG Grasia. uid: unikalny przyrostek identyfikatorów gradientów. viewBox: "-14 -34 284 284" (cały) albo "20 20 190 190" (twarz w kółku). */
export function grasAvatarSvg(c: GrasConfig, opts: { uid: string; mood?: Mood; background?: boolean } = { uid: "g" }) {
  const col = pick(GRAS_COLORS, c.color);
  const bg = pick(GRAS_BGS, c.bg);
  const hairCol = "#" + (GRAS_HAIR_COLORS.find((h) => h.id === c.hairc)?.id ?? "6b3a1f");
  const mood = opts.mood ?? "idle";
  const gx = `gx-${opts.uid}`;
  const body = col.c === "url(#GX)" ? `url(#${gx})` : col.c;
  const flat = col.c === "url(#GX)" ? "#4c1d95" : col.c;
  const antennaBehind = c.hat === "antenna" && c.hair !== "bun" && c.hair !== "mohawk";
  return [
    `<defs><linearGradient id="${gx}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#0e7490"/></linearGradient>`,
    `<radialGradient id="bg-${opts.uid}" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${bg.a}"/><stop offset="1" stop-color="${bg.b}"/></radialGradient></defs>`,
    opts.background === false ? "" : `<rect x="-14" y="-34" width="284" height="284" fill="url(#bg-${opts.uid})"/>`,
    `<ellipse cx="115" cy="236" rx="70" ry="10" fill="#000" opacity=".35"/>`,
    antennaBehind ? hat("antenna", col.l, col.t) : "",
    hairPart(c.hair, hairCol, "back"),
    `<path d="M30 140 C30 70 70 40 115 40 C160 40 200 70 200 140 C200 200 165 228 115 228 C65 228 30 200 30 140 Z" fill="${body}"/>`,
    c.color === "galaxy" ? `<circle cx="70" cy="90" r="2" fill="#fff"/><circle cx="160" cy="200" r="2" fill="#fff"/><circle cx="175" cy="110" r="1.6" fill="#fff"/><circle cx="60" cy="190" r="1.6" fill="#fff"/>` : "",
    `<path d="M52 120 C56 80 82 58 115 56" stroke="${col.l}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".6"/>`,
    c.face === "blush" || c.face === "hearts" ? "" : `<ellipse cx="62" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/><ellipse cx="168" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/>`,
    face(c.face),
    eyes(c.eyes, mood, flat),
    c.beard === "full" ? "" : mouth(c.mouth, mood),
    beard(c.beard, hairCol),
    hairPart(c.hair, hairCol, "front"),
    earrings(c.earrings),
    `<path d="M200 150 C222 140 226 116 214 104" stroke="${body}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
    glasses(c.glasses),
    outfit(c.outfit),
    c.hat !== "antenna" ? hat(c.hat, col.l, col.t) : "",
    item(c.item),
  ].join("");
}
