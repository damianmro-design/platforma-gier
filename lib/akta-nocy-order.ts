// Stała, ale "wymieszana" kolejność opcji. Dzięki temu lista nie zdradza
// rozwiązania, a wszyscy w tym samym pokoju widzą ten sam układ.
function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  value ^= value >>> 15;
  value = Math.imul(value, 2246822507);
  value ^= value >>> 13;
  return value >>> 0;
}

export function shuffleForRoom<T extends { key: string }>(
  items: readonly T[],
  code: string,
): T[] {
  return [...items].sort(
    (a, b) => hash(`${code}:${a.key}`) - hash(`${code}:${b.key}`),
  );
}

// Osoby, które nie są sprawcą, tworzą grupę śledczą. Głos sprawcy na innego
// gracza nie może obniżać wyniku grupy.
export function groupVerdict(
  votes: Array<{ playerId: string; suspectCorrect: boolean }>,
  culpritPlayerId: string | null,
) {
  const detectives = votes.filter((vote) => vote.playerId !== culpritPlayerId);
  const correct = detectives.filter((vote) => vote.suspectCorrect).length;
  return {
    detectives: detectives.length,
    correct,
    groupWins: correct * 2 > detectives.length,
  };
}

// W3 → W4 → W5 to ta sama trasa co W3 → W5: przez W4 po prostu się przechodzi.
// Tak samo W5 w drodze powrotnej z W6 do W3.
export function normalizeOstatniKursRoute(route: readonly string[]) {
  const withoutTransit = route.filter((key) => key !== "w4");
  return withoutTransit.filter(
    (key, index) =>
      key !== withoutTransit[index - 1] &&
      !(key === "w5" && withoutTransit[index - 1] === "w6" && withoutTransit[index + 1] === "w3"),
  );
}
