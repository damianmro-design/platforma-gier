import type { ZhGameState, ZhLastEvent } from "@/lib/zakrecone-haslo";

// Baza zna wynik koła od razu. Do zatrzymania koła pokazujemy stan sprzed zakręcenia,
// żeby punkty i kolejka nie zdradziły BANKRUTA ani PAS-a.
export type ZhView = { game: ZhGameState; held: ZhGameState | null; until: number };

export function isWheelEvent(event: ZhLastEvent) {
  return event?.type === "spin" || event?.type === "bankrupt" || event?.type === "pass";
}

export function nextView(previous: ZhView | null, game: ZhGameState, now: number, holdMs: number): ZhView {
  if (!previous) return { game, held: null, until: 0 };
  const changed = game.lastEvent?.at !== previous.game.lastEvent?.at;
  if (changed && isWheelEvent(game.lastEvent)) {
    return { game, held: previous.game, until: now + holdMs };
  }
  return { game, held: now < previous.until ? previous.held : null, until: previous.until };
}

// Do pierwszego zakręcenia kołem telewizor pokazuje zasady do przeczytania na głos.
export function beforeFirstSpin(game: ZhGameState) {
  return game.roundNumber === 1 && game.lastEvent?.type === "round_start";
}

export function scoreOf(player: { totalScore: number; roundScore: number }) {
  return player.totalScore + player.roundScore;
}

export function rankPlayers(game: ZhGameState) {
  const sorted = [...game.players].sort((a, b) => scoreOf(b) - scoreOf(a));
  return sorted.map((player) => ({
    ...player,
    score: scoreOf(player),
    place: 1 + sorted.filter((other) => scoreOf(other) > scoreOf(player)).length,
  }));
}
