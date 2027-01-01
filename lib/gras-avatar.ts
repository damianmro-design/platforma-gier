// „Mój Graś”: awatar składany z części. Zapisywany jako tekst „gras:...” w polu awatara profilu.
// Rysunek w układzie Grasia (0 0 230 250), tak jak components/gras.tsx.

export type Unlock = { kind: "free" } | { kind: "level"; level: number } | { kind: "shop"; price: number } | { kind: "special"; how: string };
export type GrasPart = { id: string; name: string; unlock?: Unlock };
export type GrasConfig = {
  color: string; hair: string; hairc: string; eyes: string; mouth: string; beard: string;
  face: string; earrings: string; hat: string; glasses: string; outfit: string; item: string; bg: string; brows: string;
  beardc: string; browc: string;
};

/** Pola z kolorem włosów, zarostu i brwi (wartości z GRAS_HAIR_COLORS). */
export type GrasHairColorKey = "hairc" | "beardc" | "browc";
const HAIR_COLOR_KEYS: readonly string[] = ["hairc", "beardc", "browc"];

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
  { id: "lime", name: "Limonka", c: "#65a30d", l: "#d9f99d", t: "#f472b6" },
  { id: "peach", name: "Brzoskwinia", c: "#fb923c", l: "#ffedd5", t: "#22d3ee" },
  { id: "choco", name: "Czekolada", c: "#7c4a2d", l: "#e7c3a4", t: "#fde047" },
  { id: "snow", name: "Śnieg", c: "#cbd5e1", l: "#ffffff", t: "#38bdf8", unlock: lvl(2) },
  { id: "navy", name: "Granat", c: "#1e40af", l: "#93c5fd", t: "#fb923c", unlock: lvl(2) },
  { id: "plum", name: "Śliwka", c: "#86198f", l: "#f5d0fe", t: "#a3e635", unlock: lvl(4) },
];
export const GRAS_HAIRS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "long", name: "Długie" }, { id: "bob", name: "Boba" }, { id: "pigtails", name: "Kucyki" },
  { id: "bun", name: "Kok" }, { id: "spiky", name: "Nastroszone" }, { id: "braid", name: "Warkocz", unlock: lvl(3) },
  { id: "curls", name: "Loki", unlock: lvl(4) }, { id: "mohawk", name: "Irokez", unlock: shop(150) },
  { id: "short", name: "Krótkie" }, { id: "fade", name: "Wygolone boki" }, { id: "sidepart", name: "Przedziałek" }, { id: "quiff", name: "Na Elvisa" },
  { id: "buzz", name: "Na jeża" }, { id: "slick", name: "Ulizane" }, { id: "messy", name: "Rozczochrane" }, { id: "surfer", name: "Surfer" },
  { id: "manbun", name: "Męski kok" }, { id: "bowl", name: "Od garnka" }, { id: "balding", name: "Zakola" }, { id: "emo", name: "Grzywka emo" },
  { id: "ponytail", name: "Kitka" }, { id: "bangs", name: "Długie z grzywką" }, { id: "spacebuns", name: "Dwa koczki" }, { id: "wavy", name: "Fale" },
  { id: "afro", name: "Afro", unlock: lvl(2) }, { id: "mullet", name: "Czeski piłkarz", unlock: lvl(2) }, { id: "dreads", name: "Dredy", unlock: lvl(3) },
  { id: "twins", name: "Dwa warkocze", unlock: lvl(3) },
];
export const GRAS_HAIR_COLORS: { id: string; name: string; hex: string }[] = [
  { id: "1f1726", name: "Czarne", hex: "#1f1726" }, { id: "6b3a1f", name: "Brąz", hex: "#6b3a1f" }, { id: "e8b949", name: "Blond", hex: "#e8b949" },
  { id: "c2410c", name: "Rude", hex: "#c2410c" }, { id: "f472b6", name: "Róż", hex: "#f472b6" }, { id: "38bdf8", name: "Niebieskie", hex: "#38bdf8" },
  { id: "e5e7eb", name: "Siwe", hex: "#e5e7eb" },
  { id: "3f2314", name: "Ciemny brąz", hex: "#3f2314" }, { id: "a16207", name: "Miodowe", hex: "#a16207" }, { id: "f5ecd0", name: "Platyna", hex: "#f5ecd0" },
  { id: "dc2626", name: "Czerwone", hex: "#dc2626" }, { id: "22c55e", name: "Zielone", hex: "#22c55e" }, { id: "8b5cf6", name: "Fioletowe", hex: "#8b5cf6" },
  { id: "6b7280", name: "Szpakowate", hex: "#6b7280" },
];
export const GRAS_EYES: GrasPart[] = [
  { id: "classic", name: "Klasyczne" }, { id: "happy", name: "Wesołe" }, { id: "wink", name: "Oczko" }, { id: "sleepy", name: "Zaspane" },
  { id: "lashes", name: "Z rzęsami" }, { id: "big", name: "Wielkie", unlock: lvl(4) }, { id: "stars", name: "Gwiazdki", unlock: shop(120) },
  { id: "hearts", name: "Serduszka", unlock: shop(120) }, { id: "laser", name: "Neon", unlock: special("Seria 7 dni w Hasełku") },
  { id: "calm", name: "Błogie" }, { id: "side", name: "Patrzy w bok" }, { id: "sly", name: "Cwaniak" }, { id: "glam", name: "Makijaż" },
  { id: "dizzy", name: "Skołowane" }, { id: "tears", name: "Wzruszone" }, { id: "cat", name: "Kocie", unlock: lvl(2) }, { id: "tired", name: "Niewyspane", unlock: lvl(2) },
  { id: "money", name: "Żetony", unlock: lvl(5) },
];
export const GRAS_BROWS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "soft", name: "Delikatne" }, { id: "thick", name: "Krzaczaste" }, { id: "angry", name: "Groźne" },
  { id: "raised", name: "Uniesiona brew" }, { id: "worried", name: "Zmartwione" }, { id: "mono", name: "Monobrew" }, { id: "slit", name: "Z przerwą", unlock: lvl(2) },
];
export const GRAS_MOUTHS: GrasPart[] = [
  { id: "smile", name: "Uśmiech" }, { id: "grin", name: "Szeroki" }, { id: "tongue", name: "Język" }, { id: "o", name: "Ojej" },
  { id: "lips", name: "Szminka" }, { id: "tooth", name: "Ząbek", unlock: lvl(3) },
  { id: "smirk", name: "Zawadiacki" }, { id: "teeth", name: "Zęby" }, { id: "flat", name: "Poker face" }, { id: "kiss", name: "Buziak" },
  { id: "cat", name: "Koci" }, { id: "grumpy", name: "Maruda" }, { id: "gum", name: "Guma balonowa", unlock: lvl(2) }, { id: "braces", name: "Aparat", unlock: lvl(2) },
  { id: "fangs", name: "Wampir", unlock: lvl(3) },
];
export const GRAS_BEARDS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "stache", name: "Wąsik" }, { id: "curled", name: "Wąsy podkręcone", unlock: lvl(2) },
  { id: "stubble", name: "Zarost" }, { id: "goatee", name: "Bródka" }, { id: "full", name: "Broda", unlock: lvl(4) },
  { id: "vandyke", name: "Wąsy i bródka" }, { id: "walrus", name: "Sumiaste" }, { id: "chops", name: "Bokobrody" }, { id: "short", name: "Krótka broda" },
  { id: "viking", name: "Broda wikinga", unlock: lvl(3) }, { id: "wizard", name: "Broda maga", unlock: lvl(5) },
];
export const GRAS_FACES: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "freckles", name: "Piegi" }, { id: "blush", name: "Rumieńce" },
  { id: "hearts", name: "Serduszka", unlock: lvl(3) }, { id: "star", name: "Gwiazdka", unlock: shop(80) },
  { id: "mole", name: "Pieprzyk" }, { id: "plaster", name: "Plaster" }, { id: "scar", name: "Blizna" }, { id: "wrinkles", name: "Zmarszczki" },
  { id: "whiskers", name: "Kocie wąsy" }, { id: "clown", name: "Nos klauna", unlock: lvl(2) }, { id: "paint", name: "Barwy kibica", unlock: lvl(2) },
  { id: "bolt", name: "Błyskawica", unlock: lvl(4) },
];
export const GRAS_EARRINGS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "studs", name: "Wkrętki" }, { id: "hoops", name: "Koła" }, { id: "pearls", name: "Perły", unlock: lvl(3) },
  { id: "stars", name: "Gwiazdki", unlock: shop(100) }, { id: "dice", name: "Kostki", unlock: special("Odznaka: Wszystkiego po trochu") },
  { id: "single", name: "Jeden kolczyk" }, { id: "hearts", name: "Serduszka" }, { id: "feather", name: "Piórka", unlock: lvl(2) }, { id: "bolts", name: "Pioruny", unlock: lvl(2) },
  { id: "tunnels", name: "Tunele", unlock: lvl(4) },
];
export const GRAS_HATS: GrasPart[] = [
  { id: "antenna", name: "Antenka" }, { id: "cap", name: "Czapka" }, { id: "beanie", name: "Zimowa" }, { id: "bowhead", name: "Kokarda" },
  { id: "party", name: "Imprezowa", unlock: lvl(2) }, { id: "wreath", name: "Wianek", unlock: lvl(2) }, { id: "headphones", name: "Słuchawki", unlock: lvl(6) },
  { id: "cowboy", name: "Kowboj", unlock: shop(200) }, { id: "tophat", name: "Cylinder", unlock: shop(250) }, { id: "tiara", name: "Diadem", unlock: shop(250) },
  { id: "detective", name: "Detektyw", unlock: special("Odznaka: Śledczy") }, { id: "crown", name: "Korona", unlock: special("Podium tygodnia") },
  { id: "none", name: "Bez" },
  { id: "snapback", name: "Daszkiem w tył" }, { id: "bucket", name: "Kapelusz rybacki" }, { id: "beret", name: "Beret" }, { id: "flatcap", name: "Kaszkiet" },
  { id: "sweatband", name: "Opaska" }, { id: "catears", name: "Kocie uszy" }, { id: "bunny", name: "Królicze uszy" }, { id: "chef", name: "Kucharz" },
  { id: "helmet", name: "Kask" }, { id: "horns", name: "Rogi", unlock: lvl(2) }, { id: "halo", name: "Aureola", unlock: lvl(2) }, { id: "santa", name: "Mikołaj", unlock: lvl(2) },
  { id: "grad", name: "Absolwent", unlock: lvl(3) }, { id: "pirate", name: "Pirat", unlock: lvl(3) }, { id: "sombrero", name: "Sombrero", unlock: lvl(4) },
  { id: "viking", name: "Wiking", unlock: lvl(4) }, { id: "wizard", name: "Czarodziej", unlock: lvl(5) },
];
export const GRAS_GLASSES: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "round", name: "Okrągłe" }, { id: "shades", name: "Przeciwsłoneczne", unlock: lvl(4) },
  { id: "star", name: "Gwiazdy", unlock: shop(150) }, { id: "mask", name: "Maska", unlock: special("Odznaka: Nie do rozszyfrowania") },
  { id: "monocle", name: "Monokl", unlock: special("Polowanie: Mam Milion!") },
  { id: "nerd", name: "Kujonki" }, { id: "thin", name: "Druciane" }, { id: "aviator", name: "Pilotki" }, { id: "hearts", name: "Serca" },
  { id: "eyepatch", name: "Opaska pirata", unlock: lvl(2) }, { id: "threed", name: "Kino 3D", unlock: lvl(2) }, { id: "ski", name: "Gogle", unlock: lvl(3) },
  { id: "vr", name: "Gogle VR", unlock: lvl(5) },
];
export const GRAS_OUTFITS: GrasPart[] = [
  { id: "bow", name: "Mucha" }, { id: "tie", name: "Krawat" }, { id: "scarf", name: "Szalik" }, { id: "none", name: "Bez" },
  { id: "bandana", name: "Apaszka", unlock: lvl(3) }, { id: "chain", name: "Złoty łańcuch", unlock: shop(300) }, { id: "medal", name: "Medal", unlock: special("Podium tygodnia") },
  { id: "tshirt", name: "Koszulka" }, { id: "stripes", name: "W paski" }, { id: "hoodie", name: "Bluza" }, { id: "shirt", name: "Koszula w kratę" },
  { id: "suit", name: "Garnitur" }, { id: "dress", name: "Sukienka" }, { id: "necklace", name: "Korale" }, { id: "track", name: "Dres" },
  { id: "overalls", name: "Ogrodniczki" }, { id: "football", name: "Piłkarz", unlock: lvl(2) }, { id: "leather", name: "Ramoneska", unlock: lvl(2) },
  { id: "hawaii", name: "Hawajska", unlock: lvl(2) }, { id: "apron", name: "Fartuch", unlock: lvl(3) }, { id: "cape", name: "Peleryna", unlock: lvl(4) },
  { id: "space", name: "Kosmonauta", unlock: lvl(5) },
];
export const GRAS_ITEMS: GrasPart[] = [
  { id: "none", name: "Bez" }, { id: "mic", name: "Mikrofon" }, { id: "dice", name: "Kostka" }, { id: "balloon", name: "Balon", unlock: lvl(2) },
  { id: "mug", name: "Kubek", unlock: shop(80) }, { id: "flag", name: "Flaga", unlock: shop(100) },
  { id: "magnifier", name: "Lupa", unlock: special("Odznaka: Dobry trop") }, { id: "case", name: "Walizka", unlock: special("Polowanie: Pierwsze Polowanie") },
  { id: "pad", name: "Pad" }, { id: "phone", name: "Telefon" }, { id: "pizza", name: "Pizza" }, { id: "popcorn", name: "Popcorn" },
  { id: "juice", name: "Sok" }, { id: "ball", name: "Piłka" }, { id: "book", name: "Książka" }, { id: "flower", name: "Kwiatek" },
  { id: "cards", name: "Karty" }, { id: "icecream", name: "Lody" }, { id: "guitar", name: "Gitara", unlock: lvl(2) }, { id: "camera", name: "Aparat", unlock: lvl(2) },
  { id: "dumbbell", name: "Hantel", unlock: lvl(2) }, { id: "brush", name: "Pędzel", unlock: lvl(2) }, { id: "umbrella", name: "Parasol", unlock: lvl(3) },
  { id: "teddy", name: "Miś", unlock: lvl(3) }, { id: "wand", name: "Różdżka", unlock: lvl(4) }, { id: "sword", name: "Miecz", unlock: lvl(4) },
  { id: "trophy", name: "Puchar", unlock: lvl(6) },
];
export const GRAS_BGS: (GrasPart & { a: string; b: string })[] = [
  { id: "party", name: "Impreza", a: "#7c3aed", b: "#db2777" }, { id: "night", name: "Noc", a: "#1e1b4b", b: "#050713" },
  { id: "sea", name: "Morze", a: "#0e7490", b: "#1e3a8a" }, { id: "mint", name: "Mięta", a: "#059669", b: "#0f172a" },
  { id: "sunset", name: "Zachód", a: "#f97316", b: "#7c3aed", unlock: lvl(4) }, { id: "gold", name: "Złoto", a: "#ca8a04", b: "#422006", unlock: special("Podium tygodnia") },
  { id: "confetti", name: "Konfetti", a: "#6d28d9", b: "#1e1b4b" }, { id: "hearts", name: "Serca", a: "#fb7185", b: "#9d174d" },
  { id: "stripes", name: "Promienie", a: "#f59e0b", b: "#b91c1c" }, { id: "beach", name: "Plaża", a: "#38bdf8", b: "#0284c7" },
  { id: "forest", name: "Las", a: "#4ade80", b: "#14532d" }, { id: "city", name: "Miasto", a: "#4338ca", b: "#0f172a", unlock: lvl(2) },
  { id: "snow", name: "Śnieg", a: "#7dd3fc", b: "#1e3a8a", unlock: lvl(2) }, { id: "disco", name: "Dyskoteka", a: "#c026d3", b: "#1e1b4b", unlock: lvl(3) },
  { id: "space", name: "Kosmos", a: "#312e81", b: "#020617", unlock: lvl(5) },
];

export const GRAS_CATEGORIES = [
  { key: "color", name: "Kolor", parts: GRAS_COLORS },
  { key: "hair", name: "Włosy", parts: GRAS_HAIRS },
  { key: "eyes", name: "Oczy", parts: GRAS_EYES },
  { key: "brows", name: "Brwi", parts: GRAS_BROWS },
  { key: "mouth", name: "Buzia", parts: GRAS_MOUTHS },
  { key: "beard", name: "Zarost", parts: GRAS_BEARDS },
  { key: "face", name: "Twarz", parts: GRAS_FACES },
  { key: "earrings", name: "Kolczyki", parts: GRAS_EARRINGS },
  { key: "hat", name: "Na głowę", parts: GRAS_HATS },
  { key: "glasses", name: "Okulary", parts: GRAS_GLASSES },
  { key: "outfit", name: "Strój", parts: GRAS_OUTFITS },
  { key: "item", name: "W ręce", parts: GRAS_ITEMS },
  { key: "bg", name: "Tło", parts: GRAS_BGS },
] as const satisfies readonly { key: Exclude<keyof GrasConfig, GrasHairColorKey>; name: string; parts: readonly GrasPart[] }[];

const ORDER: (keyof GrasConfig)[] = ["color", "hair", "hairc", "eyes", "mouth", "beard", "face", "earrings", "hat", "glasses", "outfit", "item", "bg", "brows", "beardc", "browc"]; // nowe kategorie tylko na końcu, inaczej zapisane Grasie się pomieszają

export const DEFAULT_GRAS: GrasConfig = {
  color: "violet", hair: "none", hairc: "6b3a1f", eyes: "classic", mouth: "smile", beard: "none", face: "none",
  earrings: "none", hat: "antenna", glasses: "none", outfit: "bow", item: "mic", bg: "party", brows: "none", beardc: "6b3a1f", browc: "6b3a1f",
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
    if (HAIR_COLOR_KEYS.includes(k)) {
      if (GRAS_HAIR_COLORS.some((h) => h.id === v)) out[k] = v;
      return;
    }
    const cat = GRAS_CATEGORIES.find((x) => x.key === k);
    if (cat && (cat.parts as readonly GrasPart[]).some((p) => p.id === v)) out[k] = v;
  });
  // Starsze zapisy miały jeden kolor: zarost i brwi zostają w kolorze włosów.
  if (!parts[ORDER.indexOf("beardc")]) out.beardc = out.hairc;
  if (!parts[ORDER.indexOf("browc")]) out.browc = out.hairc;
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
const BODY = "M30 140 C30 70 70 40 115 40 C160 40 200 70 200 140 C200 200 165 228 115 228 C65 228 30 200 30 140 Z";
const FULL_HATS = ["cap", "beanie", "tophat", "detective", "cowboy", "snapback", "bucket", "beret", "flatcap", "chef", "helmet", "santa", "grad", "pirate", "sombrero", "viking", "wizard"];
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
    case "calm":
      return `<path d="M66 126 Q85 146 104 126 M126 126 Q145 146 164 126" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>` + sad;
    case "side":
      return whites + `<circle cx="74" cy="130" r="${p}" fill="${INK}"/><circle cx="134" cy="130" r="${p}" fill="${INK}"/><circle cx="71" cy="126" r="4" fill="#fff"/><circle cx="131" cy="126" r="4" fill="#fff"/>` + sad;
    case "sly":
      return whites + `<circle cx="92" cy="136" r="${p}" fill="${INK}"/><circle cx="138" cy="136" r="${p}" fill="${INK}"/><path d="M60 98 H110 V130 L60 114 Z M170 98 H120 V130 L170 114 Z" fill="${body}"/><path d="M62 115 L108 129 M168 115 L122 129" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    case "glam":
      return `<path d="M58 124 C60 90 108 90 111 120 Z M172 124 C170 90 122 90 119 120 Z" fill="#e879f9"/>` + whites + pupils + `<path d="M108 116 Q86 92 62 116 L50 106 M122 116 Q144 92 168 116 L180 106" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + sad;
    case "dizzy":
      return whites + `<path d="M76 120 l18 18 M94 120 l-18 18 M136 120 l18 18 M154 120 l-18 18" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` + sad;
    case "tears":
      return whites + `<circle cx="87" cy="130" r="15" fill="${INK}"/><circle cx="143" cy="130" r="15" fill="${INK}"/><circle cx="92" cy="123" r="5.5" fill="#fff"/><circle cx="148" cy="123" r="5.5" fill="#fff"/><circle cx="82" cy="137" r="3" fill="#fff"/><circle cx="138" cy="137" r="3" fill="#fff"/><path d="M68 146 q-9 14 0 18 q9 -4 0 -18z M162 146 q-9 14 0 18 q9 -4 0 -18z" fill="#7dd3fc"/>` + sad;
    case "cat":
      return `<ellipse cx="85" cy="128" rx="22" ry="24" fill="#bef264"/><ellipse cx="145" cy="128" rx="22" ry="24" fill="#bef264"/><ellipse cx="87" cy="129" rx="5" ry="18" fill="${INK}"/><ellipse cx="143" cy="129" rx="5" ry="18" fill="${INK}"/><circle cx="92" cy="119" r="4" fill="#fff"/><circle cx="148" cy="119" r="4" fill="#fff"/>` + sad;
    case "tired":
      return whites + `<circle cx="87" cy="134" r="8" fill="${INK}"/><circle cx="143" cy="134" r="8" fill="${INK}"/><path d="M61 122 Q85 98 109 122 Z M121 122 Q145 98 169 122 Z" fill="${body}"/><path d="M66 158 Q85 170 104 158 M126 158 Q145 170 164 158" stroke="${INK}" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/>` + sad;
    case "money": {
      const z = (x: number) => `<circle cx="${x}" cy="128" r="22" fill="#facc15" stroke="#ca8a04" stroke-width="4"/><path d="M${x - 7} 120 h14 l-14 17 h14 M${x - 5} 129 h10" stroke="#713f12" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
      return z(85) + z(145) + sad;
    }
    default:
      return whites + pupils + sad;
  }
}

function brows(id: string, col: string) {
  const line = (d: string, w: number) => `<path d="${d}" stroke="${INK}" stroke-opacity=".35" stroke-width="${w + 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  switch (id) {
    case "soft": return line("M66 98 Q82 86 100 94 M130 94 Q148 86 164 98", 5);
    case "thick": return line("M64 97 Q82 84 102 94 M128 94 Q148 84 166 97", 11);
    case "angry": return line("M66 88 L104 103 M164 88 L126 103", 8);
    case "raised": return line("M66 100 L102 98 M126 88 Q146 74 166 90", 7);
    case "worried": return line("M66 101 Q84 96 100 86 M164 101 Q146 96 130 86", 7);
    case "mono": return line("M64 98 Q86 84 115 96 Q144 84 166 98", 10);
    case "slit": return line("M66 97 Q82 86 102 94 M128 94 L143 89 M154 90 L166 97", 8);
    default: return "";
  }
}

function mouth(id: string, mood: Mood) {
  if (mood === "sad") return `<path d="M94 190 Q115 172 136 190" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (mood === "tense" || id === "o") return `<ellipse cx="115" cy="184" rx="9" ry="11" fill="${INK}"/>`;
  if (id === "grin" || mood === "happy") return `<path d="M88 170 Q115 208 142 170 Z" fill="${INK}"/><path d="M98 184 Q115 196 132 184 Q115 204 98 184Z" fill="#f472b6"/>`;
  if (id === "tongue") return `<path d="M92 174 Q115 196 138 174" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M106 186 q9 18 18 0z" fill="#f472b6" stroke="${INK}" stroke-width="3"/>`;
  if (id === "tooth") return `<path d="M90 172 Q115 200 140 172 Z" fill="${INK}"/><rect x="109" y="172" width="12" height="9" rx="2" fill="#fff"/>`;
  if (id === "lips") return `<path d="M94 176 Q104 168 115 174 Q126 168 136 176 Q126 196 115 196 Q104 196 94 176Z" fill="#e11d48"/><path d="M96 177 Q115 186 134 177" stroke="#9f1239" stroke-width="2.5" fill="none"/>`;
  if (id === "smirk") return `<path d="M96 184 Q122 192 138 170" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M134 164 q8 2 9 9" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (id === "teeth") return `<path d="M88 170 H142 Q140 198 115 198 Q90 198 88 170Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M90 183 H140 M102 171 V194 M115 171 V197 M128 171 V194" stroke="${INK}" stroke-width="2" opacity=".55"/>`;
  if (id === "flat") return `<path d="M96 181 H134" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
  if (id === "kiss") return `<path d="M108 170 q14 1 8 8 q-3 2 -6 2 q3 0 6 2 q6 8 -8 9" stroke="#e11d48" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M150 176 c-7 -5 -7 -11 -3 -12 c2 0 3 1 3 3 c0 -2 1 -3 3 -3 c4 1 4 7 -3 12z" fill="#fb7185"/>`;
  if (id === "cat") return `<path d="M93 176 Q96 190 105 188 Q115 186 115 174 Q115 186 125 188 Q134 190 137 176" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M108 166 h14 l-7 8z" fill="#f472b6"/>`;
  if (id === "grumpy") return `<path d="M94 190 Q115 172 136 190" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (id === "gum") return `<path d="M100 176 Q115 184 130 176" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="117" cy="190" r="17" fill="#f9a8d4"/><path d="M107 186 q3 -8 11 -8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (id === "braces") return `<path d="M88 170 Q115 212 142 170 Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M95 179 H135" stroke="#38bdf8" stroke-width="3"/><path d="M99 176 h6 v6 h-6z M112 176 h6 v6 h-6z M125 176 h6 v6 h-6z" fill="#94a3b8"/>`;
  if (id === "fangs") return `<path d="M88 172 Q115 200 142 172 Z" fill="${INK}"/><path d="M95 174 h11 l-5 15z M124 174 h11 l-6 15z" fill="#fff"/>`;
  return `<path d="M92 176 Q115 196 138 176" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
}

function beard(id: string, col: string) {
  switch (id) {
    case "stache": return `<path d="M115 168 c-10 -6 -30 -6 -36 8 c10 -4 22 2 36 0 c14 2 26 -4 36 0 c-6 -14 -26 -14 -36 -8z" fill="${col}"/>`;
    case "curled": return `<path d="M115 170 c-12 -10 -34 -8 -40 2 c-4 6 -12 6 -14 0 c2 12 16 14 24 8 c10 -4 20 -2 30 -4 c10 2 20 0 30 4 c8 6 22 4 24 -8 c-2 6 -10 6 -14 0 c-6 -10 -28 -12 -40 -2z" fill="${col}"/>`;
    case "stubble": return Array.from({ length: 34 }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * (i % 17)) / 16); const r = i < 17 ? 74 : 62; return `<circle cx="${(115 + Math.cos(a) * r).toFixed(1)}" cy="${(150 + Math.sin(a) * r * 0.82).toFixed(1)}" r="2.2" fill="${col}" opacity=".55"/>`; }).join("");
    case "goatee": return `<path d="M100 198 Q115 192 130 198 Q128 222 115 226 Q102 222 100 198Z" fill="${col}"/>`;
    case "full": return `<path d="M44 160 C46 214 84 236 115 236 C146 236 184 214 186 160 C176 188 160 168 140 170 Q115 164 90 170 C70 168 54 188 44 160Z" fill="${col}"/><path d="M92 176 Q115 196 138 176" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "vandyke": return `<path d="M115 168 c-10 -6 -28 -6 -34 7 c10 -3 22 2 34 0 c12 2 24 -3 34 0 c-6 -13 -24 -13 -34 -7z" fill="${col}"/><path d="M98 200 Q115 193 132 200 Q128 226 115 234 Q102 226 98 200Z" fill="${col}"/>`;
    case "walrus": return `<path d="M115 164 C96 156 74 166 70 196 C70 204 80 204 84 196 C92 184 106 184 115 180 C124 184 138 184 146 196 C150 204 160 204 160 196 C156 166 134 156 115 164Z" fill="${col}"/>`;
    case "chops": return `<path d="M31 124 C28 176 46 204 78 212 C84 196 76 178 62 172 C48 164 44 144 46 122Z M199 124 C202 176 184 204 152 212 C146 196 154 178 168 172 C182 164 186 144 184 122Z" fill="${col}"/>`;
    case "short": return `<path d="M34 156 C38 208 78 230 115 230 C152 230 192 208 196 156 C186 178 166 172 146 164 Q115 156 84 164 C64 172 44 178 34 156Z" fill="${col}" opacity=".9"/><path d="M92 176 Q115 196 138 176 Q115 186 92 176Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    case "viking": return `<path d="M38 154 C38 204 70 222 92 226 L88 246 L104 234 L115 250 L126 234 L142 246 L138 226 C160 222 192 204 192 154 C180 184 162 166 142 166 Q115 156 88 166 C68 166 50 184 38 154Z" fill="${col}"/><path d="M93 178 Q115 194 137 178" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M90 236 h9 M131 236 h9" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>`;
    case "wizard": return `<path d="M40 156 C38 206 74 224 84 250 L146 250 C156 224 192 206 190 156 C178 184 160 168 140 168 Q115 160 90 168 C70 168 52 184 40 156Z" fill="${col}"/><path d="M94 206 C96 222 104 236 108 250 M136 206 C134 222 126 236 122 250 M115 200 V250" stroke="#000" stroke-opacity=".16" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M94 178 Q115 192 136 178" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    default: return "";
  }
}

function face(id: string) {
  switch (id) {
    case "freckles": return [[54, 156], [64, 162], [56, 168], [70, 154], [160, 154], [170, 160], [176, 168], [164, 166]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#7c2d12" opacity=".55"/>`).join("");
    case "blush": return `<ellipse cx="62" cy="166" rx="17" ry="10" fill="#fb7185" opacity=".6"/><ellipse cx="168" cy="166" rx="17" ry="10" fill="#fb7185" opacity=".6"/>`;
    case "hearts": return `<path d="M54 162 C54 156 62 156 62 162 C62 156 70 156 70 162 C70 168 62 174 62 174 C62 174 54 168 54 162 Z" fill="#fff" opacity=".8"/><path d="M160 162 C160 156 168 156 168 162 C168 156 176 156 176 162 C176 168 168 174 168 174 C168 174 160 168 160 162 Z" fill="#fff" opacity=".8"/>`;
    case "star": return `<path d="M168 150 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#facc15"/>`;
    case "mole": return `<circle cx="150" cy="172" r="4" fill="#1c1917"/>`;
    case "plaster": return `<g transform="rotate(-18 166 164)"><rect x="148" y="157" width="36" height="14" rx="7" fill="#fcd9b6"/><rect x="159" y="157" width="14" height="14" fill="#f5b88a"/></g>`;
    case "scar": return `<path d="M170 148 L154 176" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/><path d="M160 154 l10 6 M155 163 l10 6" stroke="#fff" stroke-opacity=".75" stroke-width="3.5" stroke-linecap="round"/>`;
    case "wrinkles": return `<path d="M90 80 Q115 73 140 80 M96 70 Q115 64 134 70 M50 118 l-9 -5 M50 128 l-10 1 M180 118 l9 -5 M180 128 l10 1 M80 166 Q72 176 78 188 M150 166 Q158 176 152 188" stroke="${INK}" stroke-opacity=".4" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case "whiskers": return `<path d="M72 164 L40 156 M72 172 L38 173 M72 180 L42 190 M158 164 L190 156 M158 172 L192 173 M158 180 L188 190" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    case "clown": return `<circle cx="115" cy="154" r="14" fill="#ef4444"/><circle cx="110" cy="149" r="4" fill="#fff" opacity=".8"/>`;
    case "paint": return `<rect x="44" y="156" width="32" height="10" fill="#fff"/><rect x="44" y="166" width="32" height="10" fill="#dc2626"/><rect x="154" y="156" width="32" height="10" fill="#fff"/><rect x="154" y="166" width="32" height="10" fill="#dc2626"/>`;
    case "bolt": return `<path d="M150 76 L176 92 L162 102 L182 124 L166 148 L172 160 L146 150 L156 126 L140 106 L152 96Z" fill="#ef4444"/><path d="M152 82 L170 93 L157 102 L174 124 L160 146" stroke="#facc15" stroke-width="4" fill="none" stroke-linejoin="round"/>`;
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
    case "single": return `<circle cx="32" cy="167" r="9" fill="none" stroke="#facc15" stroke-width="4"/>`;
    case "hearts": return at((x, y) => `<path d="M${x} ${y - 2} v6" stroke="#e5e7eb" stroke-width="2"/><path d="M${x} ${y + 21} c-13 -8 -12 -17 -6 -18 c4 0 6 2 6 5 c0 -3 2 -5 6 -5 c6 1 7 10 -6 18z" fill="#f43f5e"/>`);
    case "feather": return at((x, y) => `<path d="M${x} ${y - 2} v8" stroke="#facc15" stroke-width="2.5"/><path d="M${x} ${y + 4} q10 14 0 32 q-10 -18 0 -32z" fill="#22d3ee"/><path d="M${x} ${y + 8} v28" stroke="#fff" stroke-width="1.8"/>`);
    case "bolts": return at((x, y) => `<path d="M${x + 3} ${y - 2} l-9 14 h6 l-4 13 l12 -17 h-6 l4 -10z" fill="#facc15" stroke="#a16207" stroke-width="1.2"/>`);
    case "tunnels": return at((x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#0b0a1c" stroke="#a1a1aa" stroke-width="4"/>`);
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
      case "bangs": return `<path d="M24 150 C16 66 62 26 115 26 C168 26 214 66 206 150 L212 218 H176 L182 190 H48 L54 218 H18 Z" fill="${col}"/>`;
      case "wavy": return `<path d="M28 130 C18 66 62 26 115 26 C168 26 212 66 202 130 C220 146 204 162 214 178 C226 198 206 220 186 210 L48 210 C24 220 4 198 16 178 C26 162 10 146 28 130Z" fill="${col}"/>`;
      case "ponytail": return `<path d="M160 40 C206 14 236 60 214 104 C208 124 218 138 226 144 C196 150 180 122 186 96 C190 74 176 60 160 64Z" fill="${col}"/>`;
      case "spacebuns": return `<circle cx="58" cy="36" r="25" fill="${col}"/><circle cx="172" cy="36" r="25" fill="${col}"/><path d="M46 30 q10 -12 22 -4 M160 26 q12 -8 22 4" stroke="#000" stroke-opacity=".18" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case "twins": return [34, 196].map((x) => `<path d="M${x} 110 C${x < 115 ? "14 140 14 176 22 208" : "216 140 216 176 208 208"}" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/>`).join("") + `<path d="M12 142 l18 8 M8 164 l20 6 M10 186 l20 6 M218 142 l-18 8 M222 164 l-20 6 M220 186 l-20 6" stroke="#000" stroke-opacity=".22" stroke-width="4"/><circle cx="23" cy="214" r="8" fill="#22d3ee"/><circle cx="207" cy="214" r="8" fill="#22d3ee"/>`;
      case "afro": return [[115, 22, 38], [72, 34, 36], [158, 34, 36], [40, 66, 36], [190, 66, 36], [26, 106, 32], [204, 106, 32], [115, 80, 78]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join("");
      case "manbun": return `<circle cx="115" cy="16" r="19" fill="${col}"/><path d="M104 10 q10 -10 22 0" stroke="#000" stroke-opacity=".2" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="101" y="29" width="28" height="8" rx="4" fill="#22d3ee"/>`;
      case "surfer": return `<path d="M26 140 C18 66 62 28 115 28 C168 28 212 66 204 140 C214 156 204 170 212 188 C198 192 190 186 184 176 H46 C40 186 32 192 18 188 C26 170 16 156 26 140Z" fill="${col}"/>`;
      case "mullet": return `<path d="M32 130 C26 66 66 30 115 30 C164 30 204 66 198 130 L206 196 L192 190 L186 210 L172 198 H58 L44 210 L38 190 L24 196Z" fill="${col}"/>`;
      case "dreads": return [[36, 96, 14, 186], [30, 108, 30, 204], [48, 70, 46, 208], [194, 96, 216, 186], [200, 108, 200, 204], [182, 70, 184, 208]].map(([a, b, c, d]) => `<path d="M${a} ${b} Q${(a + c) / 2 + (a < 115 ? -12 : 12)} ${(b + d) / 2} ${c} ${d}" stroke="${col}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M${c - 6} ${d - 14} h12" stroke="#facc15" stroke-width="4"/>`).join("");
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
    case "short": return `<path d="M36 118 C36 58 72 28 115 28 C158 28 194 58 194 118 L184 112 C182 96 174 86 164 80 C132 84 96 82 78 72 C62 82 48 94 46 112Z" fill="${col}"/><path d="M84 46 Q108 36 136 42" stroke="#fff" stroke-opacity=".22" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "fade": return `<path d="M35 122 C34 92 46 68 62 56 L72 72 C56 86 48 102 46 120Z M195 122 C196 92 184 68 168 56 L158 72 C174 86 182 102 184 120Z" fill="${col}" opacity=".5"/><path d="M56 78 C48 44 78 20 118 20 C158 20 184 42 174 78 C150 64 84 64 56 78Z" fill="${col}"/><path d="M80 40 Q104 28 136 34" stroke="#fff" stroke-opacity=".22" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "sidepart": return `<path d="M36 116 C36 58 72 28 115 28 C158 28 194 58 194 116 L185 108 C184 88 168 74 148 70 C120 68 98 60 84 46 C82 68 60 84 45 110Z" fill="${col}"/><path d="M84 46 C102 60 126 66 150 68" stroke="#000" stroke-opacity=".22" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M112 42 Q140 42 160 58" stroke="#fff" stroke-opacity=".2" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case "quiff": return `<path d="M36 120 C34 88 46 66 62 54 L72 74 C56 86 48 102 46 118Z M194 120 C196 88 184 66 168 54 L158 74 C174 86 182 102 184 118Z" fill="${col}"/><path d="M58 80 C34 40 62 12 98 14 C128 -12 186 4 184 42 C184 62 178 74 172 82 C158 62 112 84 58 80Z" fill="${col}"/><path d="M70 62 C72 36 104 30 128 34 C146 36 158 28 160 20 M92 66 C104 50 138 54 166 46" stroke="#000" stroke-opacity=".2" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case "buzz": return `<path d="M38 110 C40 60 76 34 115 34 C154 34 190 60 192 110 C176 82 146 70 115 70 C84 70 54 82 38 110Z" fill="${col}" opacity=".72"/>` + [[64, 72], [80, 60], [98, 52], [116, 50], [134, 53], [152, 61], [167, 73], [90, 64], [125, 61], [108, 62], [143, 66]].map(([x, y]) => `<path d="M${x} ${y} v-5" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`).join("");
    case "slick": return `<path d="M36 112 C38 58 74 28 115 28 C156 28 192 58 194 112 C180 82 150 64 115 64 C80 64 50 82 36 112Z" fill="${col}"/><path d="M62 76 C70 54 88 42 104 38 M92 64 C96 52 104 44 114 38 M138 64 C136 52 130 44 124 38 M168 76 C160 54 146 44 134 38" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "messy": return `<path d="M34 120 L30 92 L42 96 L36 66 L54 72 L54 42 L74 54 L82 24 L100 42 L120 16 L130 40 L154 26 L156 52 L178 46 L176 70 L196 72 L188 94 L200 100 L192 122 C186 104 178 92 168 84 L160 98 L146 80 L132 96 L116 78 L100 96 L86 80 L72 98 L62 86 C52 94 42 106 34 120Z" fill="${col}"/>`;
    case "surfer": return `<path d="M34 142 C26 60 76 30 115 30 C154 30 204 60 196 142 C190 110 166 82 118 52 C66 82 42 110 34 142Z" fill="${col}"/><path d="M104 44 C74 60 54 84 44 110 M130 44 C158 60 176 84 186 110" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "manbun": return `<path d="M36 112 C38 58 74 30 115 30 C156 30 192 58 194 112 C180 82 150 64 115 64 C80 64 50 82 36 112Z" fill="${col}"/><path d="M58 82 C72 58 92 44 108 38 M172 82 C158 58 138 44 122 38 M115 62 V40" stroke="#000" stroke-opacity=".2" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "bowl": return `<path d="M30 128 C26 56 70 24 115 24 C160 24 204 56 200 128 L184 128 C184 112 180 102 174 96 H56 C50 102 46 112 46 128Z" fill="${col}"/><path d="M62 62 Q84 38 120 38" stroke="#fff" stroke-opacity=".25" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    case "balding": return [[34, 112, 13], [32, 130, 12], [42, 96, 11], [196, 112, 13], [198, 130, 12], [188, 96, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join("") + `<path d="M104 42 q-6 -16 6 -22 M115 40 q0 -14 10 -18 M126 42 q6 -10 16 -10" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case "emo": return `<path d="M32 132 C28 56 74 24 120 24 C166 24 200 58 196 124 C190 104 180 90 166 80 C150 116 102 146 50 144 L56 130 L40 138Z" fill="${col}"/><path d="M152 52 C130 92 96 118 62 130 M126 42 C108 78 78 106 50 118" stroke="#fff" stroke-opacity=".2" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "ponytail": return `<path d="M38 108 C40 56 76 30 115 30 C154 30 190 56 192 108 C170 78 142 66 112 66 C84 66 60 78 38 108Z" fill="${col}"/><circle cx="172" cy="52" r="9" fill="#ec4899"/>`;
    case "bangs": return `<path d="M34 128 C32 56 74 30 115 30 C156 30 198 56 196 128 C190 112 186 104 180 98 L166 100 L150 97 L134 101 L115 98 L96 101 L80 97 L64 100 L50 98 C44 104 40 112 34 128Z" fill="${col}"/><path d="M86 52 Q112 42 142 50" stroke="#fff" stroke-opacity=".25" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "wavy": return `<path d="M34 132 C28 56 76 30 115 30 C154 30 202 56 196 132 C192 108 178 96 164 90 C142 84 138 68 132 54 C122 78 92 84 70 92 C52 98 42 112 34 132Z" fill="${col}"/>`;
    case "spacebuns": case "twins": return `<path d="M36 112 C38 58 76 32 115 32 C154 32 192 58 194 112 C176 84 146 74 115 46 C84 74 54 84 36 112Z" fill="${col}"/>`;
    case "afro": return [[46, 92, 18], [62, 74, 19], [84, 62, 19], [115, 58, 20], [146, 62, 19], [168, 74, 19], [184, 92, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join("");
    case "mullet": return `<path d="M34 122 C32 58 74 28 115 28 C156 28 198 58 196 122 L186 112 C184 98 178 90 170 84 L158 96 L146 82 L130 94 L115 80 L100 94 L84 82 L72 96 L60 84 C52 90 46 98 44 112Z" fill="${col}"/><path d="M78 48 Q108 36 142 44" stroke="#fff" stroke-opacity=".22" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "dreads": return `<path d="M36 110 C38 56 74 28 115 28 C156 28 192 56 194 110 C178 80 148 68 115 68 C82 68 52 80 36 110Z" fill="${col}"/>` + [[64, 74, 52, 112], [84, 64, 76, 96], [146, 64, 156, 94], [166, 74, 178, 112]].map(([a, b, c, d]) => `<path d="M${a} ${b} L${c} ${d}" stroke="${col}" stroke-width="13" stroke-linecap="round"/>`).join("") + `<path d="M96 38 L88 62 M115 36 V64 M134 38 L142 62 M76 46 L64 72 M154 46 L166 72" stroke="#000" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>`;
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
    case "snapback": return `<path d="M44 90 C42 30 188 30 186 90 C160 74 70 74 44 90Z" fill="#f97316"/><path d="M92 80 Q115 48 138 80 Q115 74 92 80Z" fill="#1e1b4b"/><path d="M88 80 Q115 73 142 80" stroke="#22d3ee" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="115" cy="43" r="5" fill="#fed7aa"/>`;
    case "bucket": return `<path d="M70 66 L80 24 Q115 14 150 24 L160 66Z" fill="#4d7c0f"/><path d="M70 58 C50 68 36 84 30 98 Q115 66 200 98 C194 84 180 68 160 58 Q115 46 70 58Z" fill="#65a30d"/><path d="M72 60 Q115 48 158 60" stroke="#365314" stroke-width="4" fill="none"/>`;
    case "beret": return `<path d="M48 78 C22 44 74 14 128 20 C182 22 206 54 180 78 C140 62 90 62 48 78Z" fill="#be123c"/><path d="M118 22 q-2 -10 6 -14" stroke="#be123c" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M70 46 Q92 32 120 32" stroke="#fda4af" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case "flatcap": return `<path d="M44 84 C36 42 92 22 134 28 C178 32 198 60 188 84 C150 66 84 66 44 84Z" fill="#57534e"/><path d="M40 86 C80 62 150 62 190 86 C206 96 196 100 184 97 C140 80 90 80 46 97 C34 100 26 96 40 86Z" fill="#44403c"/><path d="M76 34 L92 66 M112 27 L115 62 M150 32 L140 66 M52 56 Q115 36 184 58" stroke="#a8a29e" stroke-width="2.5" opacity=".6" fill="none"/>`;
    case "sweatband": return `<path d="M42 90 C60 68 170 68 188 90 L192 74 C170 52 60 52 38 74Z" fill="#ef4444"/><path d="M40 82 C60 60 170 60 190 82" stroke="#fff" stroke-width="4" fill="none"/>`;
    case "catears": return `<path d="M52 82 L46 20 L94 48Z M178 82 L184 20 L136 48Z" fill="#18181b"/><path d="M59 66 L56 36 L80 50Z M171 66 L174 36 L150 50Z" fill="#f9a8d4"/><path d="M52 78 C72 42 158 42 178 78" stroke="#18181b" stroke-width="7" fill="none"/>`;
    case "bunny": return `<path d="M74 58 C48 10 62 -28 78 -26 C96 -24 100 12 96 48Z M156 58 C182 10 168 -28 152 -26 C134 -24 130 12 134 48Z" fill="#f8fafc"/><path d="M80 44 C66 10 70 -12 78 -12 C88 -10 90 14 88 42Z M150 44 C164 10 160 -12 152 -12 C142 -10 140 14 142 42Z" fill="#f9a8d4"/><path d="M52 78 C72 42 158 42 178 78" stroke="#f8fafc" stroke-width="8" fill="none"/>`;
    case "chef": return `<path d="M68 46 C34 34 52 -10 86 2 C98 -22 134 -22 146 2 C178 -10 198 34 162 46Z" fill="#f8fafc"/><path d="M64 40 H166 L162 74 Q115 62 68 74Z" fill="#e2e8f0"/><path d="M92 14 V38 M115 8 V38 M138 14 V38" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>`;
    case "helmet": return `<path d="M44 82 C40 18 190 18 186 82Z" fill="#facc15"/><path d="M100 30 Q115 20 130 30 V78 H100Z" fill="#eab308"/><path d="M34 86 Q115 62 196 86 Q198 94 188 94 Q115 74 42 94 Q32 94 34 86Z" fill="#ca8a04"/><path d="M62 62 Q68 46 84 38" stroke="#fef9c3" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case "horns": return `<path d="M58 72 C36 52 38 24 50 10 C52 32 64 44 84 52Z M172 72 C194 52 192 24 180 10 C178 32 166 44 146 52Z" fill="#dc2626"/><path d="M50 46 q2 -10 0 -20 M180 46 q-2 -10 0 -20" stroke="#fca5a5" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "halo": return `<ellipse cx="115" cy="10" rx="50" ry="13" fill="none" stroke="#fde047" stroke-width="9"/><ellipse cx="115" cy="8" rx="50" ry="12" fill="none" stroke="#fef9c3" stroke-width="3"/>`;
    case "santa": return `<path d="M52 76 C58 26 110 0 160 14 C190 22 204 44 206 62 C188 48 178 50 176 76Z" fill="#dc2626"/><path d="M160 16 C176 30 182 50 178 74" stroke="#991b1b" stroke-width="4" fill="none"/><circle cx="206" cy="68" r="13" fill="#f8fafc"/><rect x="42" y="66" width="146" height="22" rx="11" fill="#f8fafc"/>`;
    case "grad": return `<path d="M62 50 H168 V80 Q115 62 62 80Z" fill="#1e293b"/><path d="M115 6 L204 38 L115 68 L26 38Z" fill="#0f172a" stroke="#334155" stroke-width="3"/><path d="M115 38 L184 46 V78" stroke="#facc15" stroke-width="4" fill="none"/><path d="M178 76 h12 l3 20 h-18z" fill="#facc15"/>`;
    case "pirate": return `<path d="M34 74 C38 40 76 46 84 20 Q115 -4 146 20 C154 46 192 40 196 74 Q115 44 34 74Z" fill="#18181b" stroke="#facc15" stroke-width="4" stroke-linejoin="round"/><circle cx="115" cy="28" r="11" fill="#f8fafc"/><rect x="108" y="34" width="14" height="9" rx="3" fill="#f8fafc"/><circle cx="111" cy="27" r="3" fill="#18181b"/><circle cx="119" cy="27" r="3" fill="#18181b"/><path d="M98 48 L132 42 M98 42 L132 48" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>`;
    case "sombrero": return `<path d="M80 62 C80 8 150 8 150 62Z" fill="#f59e0b"/><path d="M0 50 C14 90 216 90 230 50 C214 66 170 70 115 70 C60 70 16 66 0 50Z" fill="#d97706"/><path d="M10 62 C40 84 190 84 220 62" stroke="#dc2626" stroke-width="5" fill="none" stroke-dasharray="10 7"/><path d="M80 54 Q115 64 150 54" stroke="#16a34a" stroke-width="8" fill="none"/>`;
    case "viking": return `<path d="M52 58 C18 54 10 20 20 -4 C28 20 42 30 66 36Z M178 58 C212 54 220 20 210 -4 C202 20 188 30 164 36Z" fill="#fef3c7"/><path d="M48 82 C46 16 184 16 182 82Z" fill="#94a3b8"/><path d="M108 24 H122 V80 H108Z" fill="#64748b"/><path d="M42 74 Q115 58 188 74 V90 Q115 72 42 90Z" fill="#a16207"/><circle cx="64" cy="78" r="4" fill="#fde047"/><circle cx="92" cy="74" r="4" fill="#fde047"/><circle cx="138" cy="74" r="4" fill="#fde047"/><circle cx="166" cy="78" r="4" fill="#fde047"/>`;
    case "wizard": return `<path d="M62 68 C84 40 92 -4 132 -30 C130 -12 142 -4 150 -2 C140 4 138 10 142 24 C148 44 158 58 168 68Z" fill="#4338ca"/><path d="M28 74 C60 50 170 50 202 74 C170 92 60 92 28 74Z" fill="#3730a3"/><path d="M110 20 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#fde047"/><circle cx="136" cy="44" r="4" fill="#fde047"/><circle cx="92" cy="54" r="3" fill="#fde047"/>`;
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
    case "nerd": return `<rect x="54" y="106" width="56" height="44" rx="9" fill="#fff" fill-opacity=".14" stroke="#0f172a" stroke-width="9"/><rect x="120" y="106" width="56" height="44" rx="9" fill="#fff" fill-opacity=".14" stroke="#0f172a" stroke-width="9"/><path d="M110 120 h10" stroke="#0f172a" stroke-width="9"/><rect x="110" y="115" width="10" height="11" fill="#fff"/>`;
    case "thin": return `<ellipse cx="85" cy="130" rx="27" ry="23" fill="#fff" fill-opacity=".12" stroke="#eab308" stroke-width="3.5"/><ellipse cx="145" cy="130" rx="27" ry="23" fill="#fff" fill-opacity=".12" stroke="#eab308" stroke-width="3.5"/><path d="M112 126 q3 -5 6 0 M58 126 l-20 -5 M172 126 l20 -5" stroke="#eab308" stroke-width="3.5" fill="none"/>`;
    case "aviator": return `<path d="M56 112 H110 C112 140 100 154 84 154 C66 154 54 136 56 112Z M174 112 H120 C118 140 130 154 146 154 C164 154 176 136 174 112Z" fill="#334155" fill-opacity=".93" stroke="#facc15" stroke-width="4"/><path d="M104 112 H126" stroke="#facc15" stroke-width="5"/><path d="M66 122 L78 142 M132 122 L144 142" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>`;
    case "hearts": { const h = (x: number) => `<path d="M${x} 158 C${x - 44} 132 ${x - 34} 100 ${x - 14} 102 C${x - 5} 102 ${x} 108 ${x} 114 C${x} 108 ${x + 5} 102 ${x + 14} 102 C${x + 34} 100 ${x + 44} 132 ${x} 158Z" fill="#e11d48" fill-opacity=".9" stroke="#fecdd3" stroke-width="4"/>`; return h(83) + h(147) + `<path d="M67 114 q4 -5 9 -4 M131 114 q4 -5 9 -4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
    case "eyepatch": return `<path d="M44 96 L186 128" stroke="#0b0a1c" stroke-width="5"/><path d="M120 106 C130 98 164 102 172 114 C174 142 160 158 146 158 C128 156 118 138 120 106Z" fill="#0b0a1c"/>`;
    case "threed": return `<path d="M48 106 H182 V146 H126 L115 132 L104 146 H48Z" fill="#f8fafc"/><rect x="56" y="113" width="44" height="26" rx="4" fill="#ef4444"/><rect x="130" y="113" width="44" height="26" rx="4" fill="#06b6d4"/>`;
    case "ski": return `<path d="M34 118 L196 118 V138 L34 138Z" fill="#0f172a"/><path d="M54 104 H176 Q186 128 174 150 Q150 158 126 150 Q115 138 104 150 Q80 158 56 150 Q44 128 54 104Z" fill="#f97316" stroke="#f8fafc" stroke-width="6" stroke-linejoin="round"/><path d="M68 116 L90 116 L74 140Z M132 116 L160 116 L140 142Z" fill="#fff" opacity=".4"/>`;
    case "vr": return `<path d="M32 114 H198 V140 H32Z" fill="#334155"/><rect x="48" y="98" width="134" height="60" rx="18" fill="#e2e8f0"/><rect x="56" y="106" width="118" height="44" rx="13" fill="#0f172a"/><path d="M70 136 Q92 112 115 128 T160 120" stroke="#22d3ee" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    default: return "";
  }
}

/** Ubranie: dół ciała Grasia, przycięty do jego kształtu. */
function outfit(id: string, clip: string) {
  const wear = (color: string, extra = "", over = "") => `<g clip-path="url(#${clip})"><path d="M16 168 Q115 232 214 168 V244 H16Z" fill="${color}"/>${extra}</g>${over}`;
  const edge = (color: string, w = 6) => `<path d="M16 168 Q115 232 214 168" stroke="${color}" stroke-width="${w}" fill="none"/>`;
  switch (id) {
    case "bow": return `<path d="M93 198 L115 207 L93 216 Z M137 198 L115 207 L137 216 Z" fill="#e879f9"/><circle cx="115" cy="207" r="6" fill="#22d3ee"/>`;
    case "tie": return `<path d="M106 200 h18 l-4 8 h-10z" fill="#1d4ed8"/><path d="M110 208 h10 l6 26 -11 8 -11 -8z" fill="#2563eb"/><path d="M112 216 l12 6 M110 226 l14 6" stroke="#93c5fd" stroke-width="3"/>`;
    case "scarf": return `<path d="M64 196 C90 214 140 214 166 196 L170 210 C140 228 90 228 60 210 Z" fill="#dc2626"/><path d="M138 212 l8 30 -16 2 -4 -28z" fill="#dc2626"/><path d="M76 204 l2 10 M96 210 l1 10 M118 212 v10 M140 208 l-1 10 M134 226 l14 -2 M136 236 l12 -2" stroke="#fecaca" stroke-width="4"/>`;
    case "bandana": return `<path d="M66 196 C90 210 140 210 164 196 L115 238 Z" fill="#f59e0b"/><circle cx="100" cy="210" r="3" fill="#fff"/><circle cx="125" cy="216" r="3" fill="#fff"/><circle cx="114" cy="226" r="3" fill="#fff"/><circle cx="140" cy="206" r="3" fill="#fff"/>`;
    case "medal": return `<path d="M96 192 L108 222 M134 192 L122 222" stroke="#2563eb" stroke-width="8"/><circle cx="115" cy="226" r="14" fill="#facc15" stroke="#fef08a" stroke-width="3"/><path d="M115 218 l3 6 6 1 -4 4 1 6 -6 -3 -6 3 1 -6 -4 -4 6 -1z" fill="#fff"/>`;
    case "chain": return `<path d="M72 196 C90 222 140 222 158 196" stroke="#facc15" stroke-width="7" fill="none" stroke-dasharray="4 5" stroke-linecap="round"/><circle cx="115" cy="222" r="12" fill="#facc15"/><path d="M110 216 h10 l-10 12 h10" stroke="#713f12" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M113 212 l4 -2" stroke="#713f12" stroke-width="2.4"/>`;
    case "tshirt": return wear("#0ea5e9", edge("#0369a1")) + `<path d="M112 206 h10 l-4 7 h6 l-12 13 3 -9 h-6z" fill="#fde047"/>`;
    case "stripes": return wear("#f8fafc", `<path d="M16 180 Q115 244 214 180 M16 196 Q115 260 214 196 M16 212 Q115 276 214 212" stroke="#1d4ed8" stroke-width="7" fill="none"/>` + edge("#1d4ed8", 5));
    case "hoodie": return wear("#475569", edge("#334155", 16), `<path d="M100 206 V226 M130 206 V226" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="227" r="3.5" fill="#f8fafc"/><circle cx="130" cy="227" r="3.5" fill="#f8fafc"/>`);
    case "shirt": return wear("#dc2626", `<path d="M40 170 V240 M64 180 V240 M88 190 V240 M142 190 V240 M166 180 V240 M190 170 V240" stroke="#7f1d1d" stroke-width="8" opacity=".7"/><path d="M16 196 Q115 250 214 196 M16 214 Q115 268 214 214" stroke="#7f1d1d" stroke-width="7" fill="none" opacity=".7"/>`, `<path d="M115 201 L90 195 L97 216Z M115 201 L140 195 L133 216Z" fill="#fca5a5"/><circle cx="115" cy="212" r="2.5" fill="#fff"/><circle cx="115" cy="222" r="2.5" fill="#fff"/>`);
    case "suit": return wear("#1e293b", "", `<path d="M90 194 Q115 204 140 194 L115 230Z" fill="#f8fafc"/><path d="M110 201 h10 l4 18 -9 11 -9 -11z" fill="#be123c"/><path d="M90 194 L80 206 L92 210 L115 230 L138 210 L150 206 L140 194 L115 228Z" fill="#334155"/>`);
    case "dress": return wear("#ec4899", edge("#fbcfe8", 7) + [[50, 200], [72, 212], [96, 218], [136, 217], [160, 210], [182, 198]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join(""));
    case "necklace": return [[62, 190], [74, 198], [87, 204], [101, 208], [115, 209], [129, 208], [143, 204], [156, 198], [168, 190]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${["#ef4444", "#facc15", "#22d3ee"][i % 3]}"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff" opacity=".8"/>`).join("");
    case "track": return wear("#15803d", `<path d="M30 172 L66 240 M42 172 L78 240 M200 172 L164 240 M188 172 L152 240" stroke="#fff" stroke-width="5"/>` + edge("#14532d", 9), `<path d="M115 200 V228" stroke="#fff" stroke-width="3" stroke-dasharray="3 2"/><rect x="111" y="206" width="8" height="9" rx="2" fill="#e5e7eb"/>`);
    case "overalls": return wear("#fde68a", `<path d="M62 176 h18 l6 30 h58 l6 -30 h18 v70 H62Z" fill="#2563eb"/>`, `<circle cx="84" cy="208" r="5" fill="#facc15"/><circle cx="146" cy="208" r="5" fill="#facc15"/><path d="M102 212 h26 v10 q-13 7 -26 0z" fill="#1d4ed8"/>`);
    case "football": return wear("#f8fafc", edge("#dc2626", 9), `<path d="M108 210 l9 -5 v21" stroke="#dc2626" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M60 196 h14 v6 h-14z" fill="#f1f5f9" stroke="#dc2626" stroke-width="1.5"/><path d="M60 202 h14 v6 h-14z" fill="#dc2626"/>`);
    case "leather": return wear("#18181b", "", `<path d="M92 195 Q115 205 138 195 L120 230 H110Z" fill="#e5e7eb"/><path d="M92 195 L72 200 L84 216 L110 230Z M138 195 L158 200 L146 216 L120 230Z" fill="#3f3f46" stroke="#52525b" stroke-width="2"/><circle cx="80" cy="205" r="2.5" fill="#e5e7eb"/><circle cx="150" cy="205" r="2.5" fill="#e5e7eb"/>`);
    case "hawaii": return wear("#0d9488", [[46, 196], [72, 210], [98, 222], [136, 220], [160, 208], [184, 194]].map(([x, y], i) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 5}" rx="3.6" ry="5.5" fill="${i % 2 ? "#fde047" : "#fb7185"}" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join(""), `<path d="M115 201 L92 195 L100 214Z M115 201 L138 195 L130 214Z" fill="#5eead4"/>`);
    case "apron": return wear("#f1f5f9", `<path d="M70 184 L82 206 H148 L160 184" stroke="#cbd5e1" stroke-width="5" fill="none"/>`, `<path d="M84 206 H146 V232 Q115 238 84 232Z" fill="#fff" stroke="#cbd5e1" stroke-width="3"/><path d="M108 212 c-8 0 -8 10 0 10 h14 c8 0 8 -10 0 -10 c-2 -6 -12 -6 -14 0z" fill="#f97316"/>`);
    case "cape": return `<path d="M58 190 Q115 216 172 190 L178 200 Q115 228 52 200Z" fill="#b91c1c"/><circle cx="115" cy="212" r="10" fill="#facc15"/><path d="M116 205 l-5 8 h4 l-2 7 7 -9 h-4z" fill="#713f12"/>`;
    case "space": return wear("#e2e8f0", edge("#f97316", 8), `<rect x="92" y="208" width="46" height="18" rx="5" fill="#475569"/><circle cx="102" cy="217" r="4" fill="#ef4444"/><circle cx="115" cy="217" r="4" fill="#facc15"/><circle cx="128" cy="217" r="4" fill="#22c55e"/><circle cx="62" cy="204" r="8" fill="#1d4ed8"/><path d="M57 206 l10 -5" stroke="#fff" stroke-width="2"/>`);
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
    case "pad": return `<g transform="rotate(-10 222 94)"><path d="M204 78 H242 C258 78 264 112 254 116 C246 118 242 106 236 104 H210 C204 106 200 118 192 116 C182 112 188 78 204 78Z" fill="#1e293b"/><path d="M206 86 v12 M200 92 h12" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/><circle cx="238" cy="88" r="3.5" fill="#f472b6"/><circle cx="246" cy="94" r="3.5" fill="#22d3ee"/><circle cx="238" cy="99" r="3.5" fill="#facc15"/></g>`;
    case "phone": return `<g transform="rotate(8 220 84)"><rect x="203" y="54" width="36" height="62" rx="8" fill="#0f172a" stroke="#475569" stroke-width="2"/><rect x="207" y="61" width="28" height="46" rx="3" fill="#7c3aed"/><path d="M216 76 l12 8 -12 8z" fill="#fff"/></g>`;
    case "pizza": return `<path d="M196 68 Q222 48 250 66 L224 120Z" fill="#fbbf24"/><path d="M194 70 Q222 46 252 68" stroke="#b45309" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="214" cy="78" r="6" fill="#dc2626"/><circle cx="233" cy="76" r="6" fill="#dc2626"/><circle cx="224" cy="95" r="5.5" fill="#dc2626"/>`;
    case "popcorn": return [[206, 66], [218, 58], [230, 60], [240, 68], [224, 70], [212, 74], [234, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="#fef3c7" stroke="#fcd34d" stroke-width="2"/>`).join("") + `<path d="M198 74 H248 L241 120 H205Z" fill="#f8fafc"/><path d="M198 74 h10 l3 46 h-6z M218 74 h10 v46 h-8z M238 74 h10 l-7 46 h-5z" fill="#dc2626"/>`;
    case "juice": return `<path d="M228 76 L236 44 L250 40" stroke="#f472b6" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M200 70 H244 L238 120 H206Z" fill="#e0f2fe" fill-opacity=".45"/><path d="M202 82 H242 L237 117 H207Z" fill="#fb923c"/><circle cx="202" cy="72" r="13" fill="#fdba74" stroke="#f97316" stroke-width="4"/><path d="M202 62 v20 M192 72 h20" stroke="#f97316" stroke-width="2"/>`;
    case "ball": return `<circle cx="224" cy="88" r="26" fill="#f8fafc" stroke="${INK}" stroke-width="3"/><path d="M224 76 l12 9 -5 14 h-14 l-5 -14z" fill="${INK}"/><path d="M224 76 V63 M236 85 l12 -5 M231 99 l8 11 M217 99 l-8 11 M212 85 l-12 -5" stroke="${INK}" stroke-width="3"/>`;
    case "book": return `<g transform="rotate(-8 222 90)"><path d="M222 72 C210 62 196 64 190 66 V112 C198 109 212 110 222 118 C232 110 246 109 254 112 V66 C248 64 234 62 222 72Z" fill="#f8fafc" stroke="#7c3aed" stroke-width="5" stroke-linejoin="round"/><path d="M222 74 V114 M199 78 h14 M199 88 h14 M231 78 h14 M231 88 h14" stroke="#94a3b8" stroke-width="3"/></g>`;
    case "flower": return `<path d="M216 120 Q214 90 222 64" stroke="#16a34a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M216 98 q16 -12 22 0 q-12 10 -22 0z" fill="#22c55e"/>` + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="223" cy="38" rx="9" ry="14" fill="#f472b6" transform="rotate(${a} 223 53)"/>`).join("") + `<circle cx="223" cy="53" r="9" fill="#fde047"/>`;
    case "cards": return [[-28, "#7c3aed"], [-6, "#22d3ee"], [16, "#f8fafc"]].map(([a, c]) => `<rect x="203" y="54" width="36" height="52" rx="6" fill="${c}" stroke="${INK}" stroke-width="2.5" transform="rotate(${a} 220 116)"/>`).join("") + `<path d="M233 88 c-12 -8 -11 -17 -5 -18 c3 0 5 2 5 5 c0 -3 2 -5 5 -5 c6 1 7 10 -5 18z" fill="#dc2626" transform="rotate(16 233 78)"/>`;
    case "icecream": return `<path d="M204 80 H242 L223 124Z" fill="#d97706"/><path d="M211 84 l20 20 M236 84 l-18 22" stroke="#92400e" stroke-width="2.5"/><circle cx="211" cy="70" r="14" fill="#f9a8d4"/><circle cx="235" cy="70" r="14" fill="#a7f3d0"/><circle cx="223" cy="52" r="14" fill="#fef3c7"/><circle cx="224" cy="37" r="5.5" fill="#dc2626"/>`;
    case "guitar": return `<g transform="rotate(24 220 92)"><rect x="215" y="6" width="10" height="70" fill="#78350f"/><rect x="211" y="-6" width="18" height="18" rx="4" fill="#451a03"/><path d="M220 62 C240 60 242 78 234 86 C250 94 246 126 220 126 C194 126 190 94 206 86 C198 78 200 60 220 62Z" fill="#dc2626"/><circle cx="220" cy="92" r="8" fill="#1c1917"/><path d="M217 8 V112 M223 8 V112" stroke="#fef3c7" stroke-width="1.5"/><rect x="210" y="110" width="20" height="5" fill="#1c1917"/></g>`;
    case "camera": return `<rect x="194" y="72" width="60" height="42" rx="8" fill="#334155"/><rect x="210" y="62" width="26" height="14" rx="4" fill="#334155"/><circle cx="224" cy="93" r="15" fill="#0f172a" stroke="#cbd5e1" stroke-width="4"/><circle cx="224" cy="93" r="7" fill="#22d3ee"/><circle cx="246" cy="81" r="3.5" fill="#facc15"/>`;
    case "dumbbell": return `<g transform="rotate(-12 222 94)"><rect x="196" y="89" width="54" height="9" fill="#94a3b8"/><rect x="186" y="72" width="13" height="43" rx="4" fill="#1e293b"/><rect x="247" y="72" width="13" height="43" rx="4" fill="#1e293b"/><rect x="198" y="79" width="7" height="29" rx="3" fill="#475569"/><rect x="241" y="79" width="7" height="29" rx="3" fill="#475569"/></g>`;
    case "brush": return `<g transform="rotate(20 220 84)"><rect x="215" y="66" width="10" height="58" rx="5" fill="#d97706"/><rect x="212" y="52" width="16" height="17" fill="#cbd5e1"/><path d="M211 54 C206 36 218 30 222 16 C230 30 234 40 229 54Z" fill="#22d3ee"/></g>`;
    case "umbrella": return `<path d="M220 44 V112 q0 12 12 10" stroke="#e5e7eb" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M172 46 C176 -12 264 -12 268 46 Q256 36 244 46 Q232 36 220 46 Q208 36 196 46 Q184 36 172 46Z" fill="#ec4899"/><path d="M196 46 Q200 10 220 2 Q240 10 244 46 Q232 36 220 46 Q208 36 196 46Z" fill="#fde047"/>`;
    case "teddy": return `<circle cx="207" cy="60" r="8" fill="#92400e"/><circle cx="239" cy="60" r="8" fill="#92400e"/><ellipse cx="223" cy="106" rx="19" ry="20" fill="#b45309"/><circle cx="223" cy="74" r="20" fill="#b45309"/><ellipse cx="223" cy="81" rx="9" ry="7" fill="#fde68a"/><circle cx="215" cy="70" r="3" fill="${INK}"/><circle cx="231" cy="70" r="3" fill="${INK}"/><circle cx="223" cy="78" r="3" fill="${INK}"/><path d="M223 96 l-10 -5 v10z M223 96 l10 -5 v10z" fill="#ef4444"/>`;
    case "wand": return `<path d="M212 120 L234 58" stroke="#1c1917" stroke-width="8" stroke-linecap="round"/><path d="M232 64 L236 52" stroke="#f8fafc" stroke-width="8" stroke-linecap="round"/><path d="M240 18 l5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1z" fill="#fde047"/><circle cx="214" cy="36" r="3.5" fill="#f0abfc"/><circle cx="260" cy="62" r="3.5" fill="#67e8f9"/>`;
    case "sword": return `<g transform="rotate(14 218 96)"><path d="M212 88 V14 L219 0 L226 14 V88Z" fill="#e2e8f0"/><path d="M219 4 V88" stroke="#94a3b8" stroke-width="3"/><rect x="200" y="86" width="38" height="9" rx="4" fill="#facc15"/><rect x="214" y="94" width="10" height="24" rx="4" fill="#7c2d12"/><circle cx="219" cy="121" r="6" fill="#facc15"/></g>`;
    case "trophy": return `<path d="M202 58 C186 56 188 84 208 84 M242 58 C258 56 256 84 236 84" stroke="#eab308" stroke-width="5" fill="none"/><path d="M201 50 H243 C243 80 236 92 222 92 C208 92 201 80 201 50Z" fill="#facc15"/><rect x="218" y="90" width="8" height="14" fill="#ca8a04"/><rect x="206" y="103" width="32" height="14" rx="3" fill="#78350f"/><path d="M210 58 q0 16 6 22" stroke="#fef9c3" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    default: return "";
  }
}

/** Rysunek na tle (za Grasiem). Najważniejsze elementy mieszczą się w kółku 20–210. */
function scenery(id: string) {
  switch (id) {
    case "confetti": return [[30, 30, 20], [60, 2, 70], [102, -14, 10], [150, 0, 40], [188, 32, 80], [214, 10, 15], [18, 76, 50], [212, 70, 35], [4, 120, 5], [236, 130, 60], [14, 170, 30], [246, 190, 10], [24, 214, 75], [214, 212, 20], [250, 40, 55], [-2, 20, 65]].map(([x, y, a], i) => `<rect x="${x}" y="${y}" width="13" height="7" rx="2" fill="${["#f472b6", "#22d3ee", "#facc15", "#4ade80"][i % 4]}" transform="rotate(${a} ${x} ${y})"/>`).join("");
    case "hearts": return [[34, 44, 1], [196, 36, 1.2], [110, 2, 0.9], [8, 110, 0.9], [224, 120, 1], [22, 200, 1.1], [232, 212, 1], [64, 6, 0.7], [160, -4, 0.8]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 16 c-22 -14 -20 -30 -10 -31 c6 0 10 4 10 9 c0 -5 4 -9 10 -9 c10 1 12 17 -10 31z" fill="#fff" opacity=".28"/>`).join("");
    case "stripes": return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const p = (d: number) => `${(115 + Math.cos((d * Math.PI) / 180) * 260).toFixed(0)} ${(125 + Math.sin((d * Math.PI) / 180) * 260).toFixed(0)}`; return `<path d="M115 125 L${p(i * 36)} L${p(i * 36 + 18)}Z" fill="#fde047" opacity=".38"/>`; }).join("");
    case "beach": return `<circle cx="196" cy="34" r="22" fill="#fde047"/><rect x="-14" y="128" width="284" height="40" fill="#0e7490"/><path d="M-14 140 q18 -8 36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0" stroke="#a5f3fc" stroke-width="4" fill="none" opacity=".7"/><rect x="-14" y="164" width="284" height="86" fill="#fcd34d"/><path d="M14 176 Q24 120 30 72" stroke="#92400e" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M30 72 Q4 58 -10 84 Q12 76 30 72 Q56 50 74 72 Q50 72 30 72 Q24 40 50 30 Q44 52 30 72 Q10 50 0 36 Q26 40 30 72Z" fill="#16a34a"/>`;
    case "forest": return [[10, 190, 1.1], [48, 170, 0.9], [190, 172, 0.95], [226, 190, 1.15], [258, 176, 0.9]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-6" y="0" width="12" height="40" fill="#78350f"/><path d="M0 -130 L30 -76 H16 L42 -36 H22 L52 6 H-52 L-22 -36 H-42 L-16 -76 H-30Z" fill="#166534"/></g>`).join("") + `<rect x="-14" y="206" width="284" height="44" fill="#15803d"/>`;
    case "city": return [[-14, 110, 40], [26, 60, 34], [60, 20, 30], [142, 30, 32], [174, 76, 34], [208, 46, 30], [238, 100, 32]].map(([x, y, w], n) => `<rect x="${x}" y="${y}" width="${w}" height="${250 - y}" fill="${n % 2 ? "#1e1b4b" : "#0b1026"}"/>` + [0, 1, 2, 3, 4, 5].map((r) => [0, 1].map((k) => (r + k + n) % 3 ? `<rect x="${x + 7 + k * 13}" y="${y + 10 + r * 20}" width="7" height="10" fill="#fde047" opacity=".8"/>` : "").join("")).join("")).join("") + `<circle cx="120" cy="2" r="13" fill="#fef9c3"/>`;
    case "snow": return [[30, 40, 5], [58, 10, 4], [96, -12, 5], [140, 4, 4], [176, 20, 6], [206, 50, 4], [16, 90, 4], [222, 96, 6], [6, 140, 5], [240, 150, 4], [250, 20, 5], [0, 0, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`).join("") + `<path d="M-14 196 Q50 172 115 194 T270 186 V250 H-14Z" fill="#f1f5f9"/>`;
    case "disco": return `<path d="M48 20 L-14 190 L40 250Z" fill="#22d3ee" opacity=".3"/><path d="M48 20 L120 250 L190 250Z" fill="#facc15" opacity=".22"/><path d="M48 20 L270 120 L270 200Z" fill="#f472b6" opacity=".3"/><path d="M48 -34 V2" stroke="#e5e7eb" stroke-width="3"/><circle cx="48" cy="22" r="23" fill="#cbd5e1"/><path d="M26 16 H70 M26 28 H70 M40 1 Q32 22 40 43 M56 1 Q64 22 56 43" stroke="#64748b" stroke-width="2.5" fill="none"/><circle cx="40" cy="14" r="4" fill="#fff"/>`;
    case "space": return [[24, 60], [54, 14], [92, -16], [140, -4], [186, 60], [212, 96], [14, 120], [236, 150], [8, 196], [250, 210], [222, 22], [20, 12]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.6 + (i % 3)}" fill="#fff"/>`).join("") + `<circle cx="190" cy="28" r="20" fill="#f97316"/><ellipse cx="190" cy="28" rx="36" ry="8" fill="none" stroke="#fde68a" stroke-width="5" transform="rotate(-18 190 28)"/>`;
    default: return "";
  }
}

const pick = <T extends GrasPart>(list: readonly T[], id: string) => list.find((x) => x.id === id) ?? list[0];

/** Wnętrze SVG Grasia. uid: unikalny przyrostek identyfikatorów gradientów. viewBox: "-14 -34 284 284" (cały) albo "20 20 190 190" (twarz w kółku). */
export function grasAvatarSvg(c: GrasConfig, opts: { uid: string; mood?: Mood; background?: boolean } = { uid: "g" }) {
  const col = pick(GRAS_COLORS, c.color);
  const bg = pick(GRAS_BGS, c.bg);
  const hex = (id: string) => GRAS_HAIR_COLORS.find((h) => h.id === id)?.hex ?? "#6b3a1f";
  const hairCol = hex(c.hairc);
  const beardCol = hex(c.beardc);
  const mood = opts.mood ?? "idle";
  const gx = `gx-${opts.uid}`;
  const body = col.c === "url(#GX)" ? `url(#${gx})` : col.c;
  const flat = col.c === "url(#GX)" ? "#4c1d95" : col.c;
  const antennaBehind = c.hat === "antenna" && !["bun", "mohawk", "afro", "quiff", "manbun"].includes(c.hair);
  // Pod pełną czapką włosy nie wystają przez jej czubek.
  const hatOn = (svg: string) => (svg && FULL_HATS.includes(c.hat) ? `<g clip-path="url(#hc-${opts.uid})">${svg}</g>` : svg);
  const ownMouth = ["full", "short", "viking", "wizard"].includes(c.beard);
  const longBeard = ["viking", "wizard"].includes(c.beard);
  return [
    `<defs><linearGradient id="${gx}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#0e7490"/></linearGradient>`,
    `<radialGradient id="bg-${opts.uid}" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${bg.a}"/><stop offset="1" stop-color="${bg.b}"/></radialGradient>`,
    `<clipPath id="bc-${opts.uid}"><path d="${BODY}"/></clipPath><clipPath id="hc-${opts.uid}"><rect x="-60" y="60" width="400" height="240"/></clipPath></defs>`,
    opts.background === false ? "" : `<rect x="-14" y="-34" width="284" height="284" fill="url(#bg-${opts.uid})"/>` + scenery(bg.id),
    `<ellipse cx="115" cy="236" rx="70" ry="10" fill="#000" opacity=".35"/>`,
    antennaBehind ? hat("antenna", col.l, col.t) : "",
    c.outfit === "cape" ? `<path d="M52 176 C22 200 8 226 2 246 H228 C222 226 208 200 178 176Z" fill="#dc2626"/>` : "",
    hatOn(hairPart(c.hair, hairCol, "back")),
    `<path d="${BODY}" fill="${body}"/>`,
    c.color === "galaxy" ? `<circle cx="70" cy="90" r="2" fill="#fff"/><circle cx="160" cy="200" r="2" fill="#fff"/><circle cx="175" cy="110" r="1.6" fill="#fff"/><circle cx="60" cy="190" r="1.6" fill="#fff"/>` : "",
    `<path d="M52 120 C56 80 82 58 115 56" stroke="${col.l}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".6"/>`,
    c.face === "blush" || c.face === "hearts" ? "" : `<ellipse cx="62" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/><ellipse cx="168" cy="168" rx="12" ry="7" fill="#fff" opacity=".35"/>`,
    face(c.face),
    eyes(c.eyes, mood, flat),
    ownMouth ? "" : mouth(c.mouth, mood),
    longBeard ? "" : beard(c.beard, beardCol),
    mood === "sad" ? "" : brows(c.brows, hex(c.browc)),
    hatOn(hairPart(c.hair, hairCol, "front")),
    earrings(c.earrings),
    `<path d="M200 150 C222 140 226 116 214 104" stroke="${body}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
    glasses(c.glasses),
    outfit(c.outfit, `bc-${opts.uid}`),
    longBeard ? beard(c.beard, beardCol) : "",
    c.hat !== "antenna" ? hat(c.hat, col.l, col.t) : "",
    item(c.item),
  ].join("");
}
