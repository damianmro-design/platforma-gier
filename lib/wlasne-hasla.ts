import { isTextClean } from "./name-filter.mjs";

// Te same limity pilnuje baza: supabase/zh-wlasne-hasla.sql.
export const MAX_PHRASES = 6;
export const PHRASE_MAX = 44;
export const TOPIC_MAX = 24;
export const DEFAULT_TOPIC = "O NAS";

// Na planszy nie ma liter Q, V i X, więc takiego hasła nie dałoby się odsłonić.
const ALLOWED = /^[A-PR-UWYZĄĆĘŁŃÓŚŹŻ0-9 ,.!?-]+$/;
const LETTER = /[A-PR-UWYZĄĆĘŁŃÓŚŹŻ]/g;
const clean = (value: unknown) => String(value ?? "").replace(/[–—]/g, "-").replace(/\s+/g, " ").trim().toUpperCase();

export type CustomPhrases = { topic: string; phrases: string[] };

/** Zwraca gotowe hasła albo komunikat, co poprawić. Puste pola pomijamy. */
export function parseCustomPhrases(topic: unknown, values: unknown[]): CustomPhrases | { error: string } {
  const phrases = values.map(clean).filter(Boolean);
  if (!phrases.length) return { error: "Wpisz przynajmniej jedno hasło." };
  if (phrases.length > MAX_PHRASES) return { error: `Możesz wpisać najwyżej ${MAX_PHRASES} haseł.` };
  for (const phrase of phrases) {
    if (phrase.length > PHRASE_MAX) return { error: `Hasło „${phrase.slice(0, 20)}…” jest za długie. Zmieść je w ${PHRASE_MAX} znakach.` };
    if (/[QVX]/.test(phrase)) return { error: `W haśle „${phrase}” jest Q, V albo X. Na planszy nie ma tych liter, więc zapisz je po polsku.` };
    if (!ALLOWED.test(phrase)) return { error: `W haśle „${phrase}” jest znak, którego plansza nie pokaże. Użyj polskich liter, cyfr i przecinków.` };
    if ((phrase.match(LETTER) ?? []).length < 4) return { error: `Hasło „${phrase}” jest za krótkie. Potrzebuje co najmniej 4 liter.` };
    if (!isTextClean(phrase)) return { error: `Hasło „${phrase}” zawiera niedozwolone słowo.` };
  }
  if (new Set(phrases).size !== phrases.length) return { error: "Dwa hasła są takie same. Zmień jedno z nich." };
  const title = clean(topic) || DEFAULT_TOPIC;
  if (title.length > TOPIC_MAX) return { error: `Skróć temat do ${TOPIC_MAX} znaków.` };
  if (!isTextClean(title)) return { error: "Temat zawiera niedozwolone słowo." };
  return { topic: title, phrases };
}
