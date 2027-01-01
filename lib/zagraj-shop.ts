// Wygląd przedmiotów ze sklepu. Ceny i nazwy pochodzą z bazy (zagraj_shop_state).

export const DEFAULT_COVER =
  "radial-gradient(circle at 20% 20%,#c026d3 0,transparent 45%),linear-gradient(120deg,#7c3aed,#4338ca 45%,#0891b2)";

export const COVER_STYLES: Record<string, string> = {
  "cover-mint": "radial-gradient(circle at 75% 25%,#bbf7d0 0,transparent 40%),linear-gradient(120deg,#047857,#0d9488 50%,#0e7490)",
  "cover-lavender": "radial-gradient(circle at 25% 30%,#f5d0fe 0,transparent 40%),linear-gradient(120deg,#a78bfa,#c084fc 45%,#818cf8)",
  "cover-volcano": "radial-gradient(circle at 50% 110%,#fbbf24 0,transparent 45%),linear-gradient(180deg,#1c1917,#7f1d1d 55%,#ea580c)",
  "cover-galaxy": "radial-gradient(1px 1px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 70% 60%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 40% 80%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 85% 20%,#fff 50%,transparent 51%),radial-gradient(circle at 60% 40%,#a855f7aa 0,transparent 45%),linear-gradient(135deg,#020617,#1e1b4b 50%,#4c1d95)",
  "cover-neon": "radial-gradient(circle at 15% 30%,#f0abfc 0,transparent 40%),linear-gradient(110deg,#a21caf,#7c3aed 40%,#06b6d4)",
  "cover-ocean": "radial-gradient(circle at 80% 10%,#a5f3fc 0,transparent 40%),linear-gradient(160deg,#0e7490,#1d4ed8 55%,#1e1b4b)",
  "cover-sunset": "radial-gradient(circle at 70% 80%,#fde68a 0,transparent 35%),linear-gradient(120deg,#f97316,#db2777 50%,#6d28d9)",
  "cover-retro": "repeating-linear-gradient(135deg,#312e81 0 18px,#4c1d95 18px 36px),linear-gradient(#312e81,#4c1d95)",
  "cover-night": "radial-gradient(circle at 20% 90%,#22d3ee55 0,transparent 30%),radial-gradient(circle at 80% 85%,#f472b655 0,transparent 30%),linear-gradient(180deg,#020617,#1e1b4b 70%,#312e81)",
  "cover-aurora": "linear-gradient(180deg,#020617,#0b1e3a)",
  "cover-wheel": "radial-gradient(circle at 75% 50%,#43157a,#120a25 70%)",
  "cover-cosmos": "radial-gradient(circle at 35% 45%,#7c3aed,#2a0f5c 50%,#050318)",
  "cover-crew": "radial-gradient(circle at 50% 110%,#f472b6,#6d28d9 55%,#1e0b45)",
  "cover-legend": "radial-gradient(circle at 30% 20%,#fef08a 0,transparent 35%),linear-gradient(120deg,#b45309,#facc15 35%,#7c3aed 75%,#1e1b4b)",
};

/** Okładka tylko za zaproszenie. Baza nadaje ją po pierwszej skutecznej zaproszonej osobie. */
export const REFERRAL_COVER = { id: "cover-crew", name: "Ekipa Grasia" } as const;

export function coverStyle(id: string | null | undefined) {
  return (id && COVER_STYLES[id]) || DEFAULT_COVER;
}

export const GIFT_ICONS: Record<string, string> = {
  "gift-coffee": "☕",
  "gift-pizza": "🍕",
  "gift-pad": "🎮",
  "gift-rose": "🌹",
  "gift-cake": "🎂",
  "gift-bear": "🧸",
  "gift-cup": "🏆",
  "gift-diamond": "💎",
};

export function giftIcon(id: string) {
  return GIFT_ICONS[id] ?? "🎁";
}

export type ShopItem = { id: string; category: "cover" | "gift"; name: string; price: number; owned: boolean; unlockLevel: number | null };
export type ShopState = { balance: number; cover: string | null; level: number; items: ShopItem[]; giftsSentToday: number };

export function shopErrorMessage(message: string) {
  if (message.includes("NOT_ENOUGH_TOKENS")) return "Masz za mało żetonów. Zagraj jeszcze trochę!";
  if (message.includes("ALREADY_OWNED")) return "Masz już ten przedmiot.";
  if (message.includes("GIFT_LIMIT")) return "Dzienny limit prezentów wyczerpany (10 dziennie, 3 dla jednej osoby).";
  if (message.includes("INVALID_RECIPIENT")) return "Nie możesz wysłać prezentu tej osobie.";
  if (message.includes("NOT_OWNED")) return "Ta okładka nie jest jeszcze Twoja.";
  return "Coś poszło nie tak. Spróbuj ponownie.";
}
