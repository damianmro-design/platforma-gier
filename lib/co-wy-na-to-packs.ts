/** Paczki pytań gry „Co Wy na to?”. Klucze muszą zgadzać się z clp_bank_questions.pack. */
export const CLP_PACKS = [
  { key: "miks", label: "Miks", emoji: "🎲", hint: "po trochu ze wszystkiego" },
  { key: "sylwester", label: "Sylwester", emoji: "🎆", hint: "domówka, północ, postanowienia" },
  { key: "swieta", label: "Święta z rodziną", emoji: "🎄", hint: "stół, prezenty, pytania cioci" },
  { key: "praca", label: "Praca", emoji: "💼", hint: "szef, maile, spotkania" },
  { key: "para", label: "Para i znajomi", emoji: "💛", hint: "randki, czat, wieczne spóźnienia" },
  { key: "polska", label: "Polska i Polacy", emoji: "🥟", hint: "reklamówki, fachowcy, kolejki" },
  { key: "jedzenie", label: "Jedzenie", emoji: "🍕", hint: "lodówka nocą i diety od jutra" },
  { key: "wakacje", label: "Wakacje", emoji: "🏖️", hint: "leżaki, parawany, lotnisko" },
] as const;

export type ClpPackKey = (typeof CLP_PACKS)[number]["key"];

export function cleanClpPack(value: unknown): ClpPackKey {
  const key = String(value ?? "").trim();
  return CLP_PACKS.find((pack) => pack.key === key)?.key ?? "miks";
}

/** Tryby gry. Klucze muszą zgadzać się z clp_room_config.mode. */
export const CLP_MODES = [
  { key: "szybki", label: "Szybki", emoji: "⚡", time: "20–30 min", rounds: "4 rundy" },
  { key: "wieczor", label: "Wielki wieczór", emoji: "🏆", time: "45–75 min", rounds: "9 rund" },
] as const;

export type ClpModeKey = (typeof CLP_MODES)[number]["key"];

export function cleanClpMode(value: unknown): ClpModeKey {
  return String(value ?? "").trim() === "wieczor" ? "wieczor" : "szybki";
}

/** Rundy rozgrywane w trybie szybkim (numery z opisu zasad); 00 to krótka rozgrzewka. */
export const CLP_QUICK_ROUNDS = ["00", "01", "02", "04", "08"];
