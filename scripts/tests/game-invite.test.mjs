import assert from "node:assert/strict";
import test from "node:test";
import { gameInviteText, inviteIsFresh, parseGameInvite } from "../../lib/game-invite.mjs";

test("zaproszenie każdej obsługiwanej gry da się odczytać", () => {
  for (const [slug, game] of [["va-banque", "Licytacja"], ["tylko-my", "Tylko My"], ["szyfr", "Szyfr"], ["zakrecone-haslo", "Zakręcone Hasło"]]) {
    assert.deepEqual(parseGameInvite(gameInviteText(slug, "ABC234", "https://www.zagraj.fun")), { game, code: "ABC234" });
  }
  assert.throws(() => gameInviteText("akta-nocy", "ABC234", "https://www.zagraj.fun"));
  assert.throws(() => gameInviteText("toString", "ABC234", "https://www.zagraj.fun"));
});

test("zwykłe i podrobione wiadomości nie są zaproszeniami", () => {
  const good = gameInviteText("szyfr", "ABC234", "https://www.zagraj.fun");
  for (const body of [null, "", "Gramy?", `${good} kliknij`, `Hej ${good}`, good.replace("Szyfr", "Inna"), good.replace("ABC234", "ABC234/../x"), good.replace("ABC234", "ABC23")]) {
    assert.equal(parseGameInvite(body), null);
  }
});

test("zaproszenie wygasa po 15 minutach", () => {
  const now = Date.parse("2026-12-26T14:00:00Z");
  assert.equal(inviteIsFresh("2026-12-26T13:50:00Z", now), true);
  assert.equal(inviteIsFresh("2026-12-26T13:44:00Z", now), false);
  assert.equal(inviteIsFresh("2026-12-26T14:10:00Z", now), false);
  assert.equal(inviteIsFresh("zła data", now), false);
});
