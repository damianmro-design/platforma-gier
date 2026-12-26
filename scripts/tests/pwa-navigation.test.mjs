import test from "node:test";
import assert from "node:assert/strict";
import { cleanPwaHistory, needsLeaveConfirmation, previousPwaPath, rememberPwaPath, showPwaNavigation } from "../../lib/pwa-navigation.mjs";

test("standalone navigation covers guide, game setup, lobby and active game, not TV or callbacks", () => {
  for (const path of ["/aplikacja", "/gry/zakrecone-haslo", "/pilot/TEST", "/pokoj/TEST", "/gra/szyfr/TEST", "/profil"]) assert.equal(showPwaNavigation(path), true, path);
  for (const path of ["/", "/tv", "/tv/kod", "/ekran/gra/TEST", "/komputer/TEST", "/auth/import", "/api/pilot/TEST"]) assert.equal(showPwaNavigation(path), false, path);
  for (const path of ["/pilot/TEST", "/pokoj/TEST", "/gra/szyfr/TEST"]) assert.equal(needsLeaveConfirmation(path), true);
  assert.equal(needsLeaveConfirmation("/gry/zakrecone-haslo"), false);
});

test("back from full-screen pilot restores its previous safe page; never reopens a room", () => {
  let history = [];
  for (const path of ["/", "/aplikacja", "/gry/zakrecone-haslo", "/pilot/TEST", "/gra/zakrecone-haslo/TEST"]) history = rememberPwaPath(history, path);
  assert.deepEqual(history, ["/", "/aplikacja", "/gry/zakrecone-haslo"]);
  assert.equal(previousPwaPath(history, "/pilot/TEST"), "/gry/zakrecone-haslo");
  history = rememberPwaPath(history, "/gry/zakrecone-haslo");
  assert.equal(previousPwaPath(history, "/gry/zakrecone-haslo"), "/aplikacja");
  history = rememberPwaPath(history, "/aplikacja");
  assert.equal(previousPwaPath(history, "/aplikacja"), "/");
  assert.deepEqual(history, ["/", "/aplikacja"]);
  assert.deepEqual(rememberPwaPath(history, "/"), ["/"]);
});

test("direct links, malformed history, external URLs, query strings and private IDs have safe fallbacks", () => {
  assert.deepEqual(cleanPwaHistory(null), []);
  assert.deepEqual(cleanPwaHistory(["https://example.com", "//example.com", "/auth/import", "/pilot/TEST", "/wiadomosci/private", "/gracz/private", "/aplikacja?token=secret", "/aplikacja#key", "/%2f", "/tv", "/", "/aplikacja"]), ["/", "/aplikacja"]);
  assert.equal(previousPwaPath([], "/pilot/TEST"), "/");
  assert.equal(previousPwaPath(["/aplikacja"], "/aplikacja"), "/");
  assert.equal(previousPwaPath(["//example.com"], "/pilot/TEST"), "/");
  assert.equal(cleanPwaHistory(Array(50).fill("/aplikacja")).length, 24);
});
