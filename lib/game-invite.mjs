// Zaproszenie do gry jest zwykłą wiadomością zaGADAj o stałej treści.
// Dzięki temu działają limity, blokady i prywatność komunikatora, bez nowych tabel.
export const INVITE_GAMES = { "va-banque": "Licytacja", "tylko-my": "Tylko My", szyfr: "Szyfr", "zakrecone-haslo": "Zakręcone Hasło" };
export const INVITE_TTL_MS = 15 * 60 * 1000;

const PATTERN = /^🎮 Zapraszam Cię do gry (Licytacja|Tylko My|Szyfr|Zakręcone Hasło)! Dołącz: https?:\/\/[^\s/]+\/pokoj\/([A-Z0-9]{6}|[A-Z0-9]{4})$/u;

export function gameInviteText(gameSlug, code, origin) {
  const game = Object.hasOwn(INVITE_GAMES, gameSlug) ? INVITE_GAMES[gameSlug] : null;
  if (!game) throw new Error("Ta gra nie obsługuje zaproszeń.");
  return `🎮 Zapraszam Cię do gry ${game}! Dołącz: ${origin}/pokoj/${code}`;
}

/** Zwraca tylko nazwę znanej gry i kod. Adres z wiadomości nigdy nie jest używany do przejścia. */
export function parseGameInvite(body) {
  const match = PATTERN.exec(String(body ?? "").trim());
  return match ? { game: match[1], code: match[2] } : null;
}

export function inviteIsFresh(createdAt, now = Date.now()) {
  const age = now - new Date(createdAt).getTime();
  // Zegar telefonu może spieszyć się lub spóźniać o chwilę.
  return Number.isFinite(age) && age > -120_000 && age < INVITE_TTL_MS;
}
