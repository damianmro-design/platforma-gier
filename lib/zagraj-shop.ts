// Wygląd przedmiotów ze sklepu. Ceny i nazwy pochodzą z bazy (zagraj_shop_state).

export const DEFAULT_COVER =
  "radial-gradient(circle at 20% 20%,#c026d3 0,transparent 45%),linear-gradient(120deg,#7c3aed,#4338ca 45%,#0891b2)";

export const COVER_STYLES: Record<string, string> = {
  "cover-neon": "radial-gradient(circle at 15% 30%,#f0abfc 0,transparent 40%),linear-gradient(110deg,#a21caf,#7c3aed 40%,#06b6d4)",
  "cover-ocean": "radial-gradient(circle at 80% 10%,#a5f3fc 0,transparent 40%),linear-gradient(160deg,#0e7490,#1d4ed8 55%,#1e1b4b)",
  "cover-sunset": "radial-gradient(circle at 70% 80%,#fde68a 0,transparent 35%),linear-gradient(120deg,#f97316,#db2777 50%,#6d28d9)",
  "cover-retro": "repeating-linear-gradient(135deg,#312e81 0 18px,#4c1d95 18px 36px),linear-gradient(#312e81,#4c1d95)",
  "cover-night": "radial-gradient(circle at 20% 90%,#22d3ee55 0,transparent 30%),radial-gradient(circle at 80% 85%,#f472b655 0,transparent 30%),linear-gradient(180deg,#020617,#1e1b4b 70%,#312e81)",
  "cover-legend": "radial-gradient(circle at 30% 20%,#fef08a 0,transparent 35%),linear-gradient(120deg,#b45309,#facc15 35%,#7c3aed 75%,#1e1b4b)",
};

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

export type ShopItem = { id: string; category: "cover" | "gift"; name: string; price: number; owned: boolean };
export type ShopState = { balance: number; cover: string | null; items: ShopItem[]; giftsSentToday: number };

export function shopErrorMessage(message: string) {
  if (message.includes("NOT_ENOUGH_TOKENS")) return "Masz za mało żetonów. Zagraj jeszcze trochę!";
  if (message.includes("ALREADY_OWNED")) return "Masz już ten przedmiot.";
  if (message.includes("GIFT_LIMIT")) return "Dzienny limit prezentów wyczerpany (10 dziennie, 3 dla jednej osoby).";
  if (message.includes("INVALID_RECIPIENT")) return "Nie możesz wysłać prezentu tej osobie.";
  if (message.includes("NOT_OWNED")) return "Najpierw kup tę okładkę.";
  return "Coś poszło nie tak. Spróbuj ponownie.";
}
