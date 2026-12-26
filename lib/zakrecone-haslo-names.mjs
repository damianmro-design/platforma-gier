import { isTextClean } from "./name-filter.mjs";

// Porządkuje imiona wpisane na telefonie prowadzącego, zanim trafią do pokoju.
export function checkPlayerNames(value, min = 3, max = 12) {
  const names = (Array.isArray(value) ? value : [])
    .map((name) => String(name ?? "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (names.length < min) return { ok: false, error: `Wpisz co najmniej ${min} osoby.` };
  if (names.length > max) return { ok: false, error: `Może grać najwyżej ${max} osób.` };
  if (names.some((name) => name.length > 20)) {
    return { ok: false, error: "Imię może mieć najwyżej 20 znaków." };
  }

  const rude = names.find((name) => !isTextClean(name));
  if (rude) return { ok: false, error: "Jedno z imion zawiera niedozwolone słowo. Wpisz inne." };

  const seen = new Set();
  for (const name of names) {
    const key = name.toLowerCase();
    if (seen.has(key)) return { ok: false, error: `Imię „${name}” powtarza się. Dopisz np. inicjał.` };
    seen.add(key);
  }
  return { ok: true, names };
}
