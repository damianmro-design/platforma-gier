import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isTvBrowser } from "../../lib/tv-device.mjs";
import { checkPlayerNames } from "../../lib/zakrecone-haslo-names.mjs";

test("imiona są czyszczone i zachowują kolejność graczy", () => {
  assert.deepEqual(checkPlayerNames([" Damian ", "Babcia  Ela", "", "Zuzia"]), {
    ok: true,
    names: ["Damian", "Babcia Ela", "Zuzia"],
  });
});

test("za mało osób, za dużo osób, powtórki i zbyt długie imiona są odrzucane", () => {
  assert.equal(checkPlayerNames(["A", "B"]).ok, false);
  assert.equal(checkPlayerNames("A,B,C").ok, false);
  assert.equal(checkPlayerNames(Array.from({ length: 13 }, (_, i) => `G${i}`)).ok, false);
  assert.match(checkPlayerNames(["Ola", "ola", "Kuba"]).error, /powtarza/);
  assert.equal(checkPlayerNames(["Ola", "Kuba", "x".repeat(21)]).ok, false);
});

test("klucz sterowania nie trafia do zewnętrznego generatora QR ani do adresu zapytania", () => {
  const tv = readFileSync("lib/tv-room.ts", "utf8");
  assert.match(tv, /\/pilot\/\$\{code\}#\$\{hostToken\}/);
  for (const path of ["lib/tv-room.ts", "components/tv/stage.tsx"]) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /qrserver/, path);
  }
});

test("telewizory dostają prostą stronę, a komputery, telefony, tablety i roboty zwykłą", () => {
  for (const agent of [
    "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36",
    "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.128 Safari/537.36 WebAppManager",
    "Mozilla/5.0 (Linux; Android 10; BRAVIA 4K UR2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Silk/112.4.1 like Chrome/112.0 Safari/537.36",
  ]) assert.equal(isTvBrowser(agent), true, agent);
  for (const agent of [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "",
  ]) assert.equal(isTvBrowser(agent), false, agent);
});
