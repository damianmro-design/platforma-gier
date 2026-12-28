import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";

const dir = await mkdtemp(join(tmpdir(), "gras-"));
test.after(() => rm(dir, { recursive: true, force: true }));
for (const name of ["gras-asystent", "akta-nocy-rules", "game-play-setup", "zagraj-game-page-rules", "zagraj-catalog-defaults"]) {
  const source = await readFile(new URL(`../../lib/${name}.ts`, import.meta.url), "utf8");
  await writeFile(join(dir, `${name}.mjs`), stripTypeScriptTypes(source).replace(/"@\/lib\/([\w-]+)"/g, '"./$1.mjs"'));
}
const { askGras, GRAS_FAQ, GRAS_GAMES, grasHello } = await import(pathToFileURL(join(dir, "gras-asystent.mjs")).href);
const all = (reply) => [reply.text, ...(reply.steps ?? [])].join(" ");

// [pytanie, gra na ekranie, co musi być w odpowiedzi]
const CASES = [
  ["kod nie działa", null, /12 godzinach/],
  ["wpisuję kod i nie działa", "szyfr", /12 godzinach/],
  ["Jak dołączyć?", null, /QR/],
  ["wyrzuciło mnie z gry!!", null, /Poproś o powrót/],
  ["wyrzucilo mnie", "akta-nocy", /Poproś o powrót/],
  ["telefon mi się rozładował", "pod-przykrywka", /Poproś o powrót/],
  ["gra nie chce wystartować", "co-ludzie-powiedza", /drużyny/],
  ["jak grac na tv", null, /zagraj\.fun\/tv/],
  ["Jak grać na telewizorze?", "zakrecone-haslo", /zagraj\.fun\/tv/],
  ["zacięła się gra", null, /Odśwież/],
  ["czy muszę mieć konto", null, /nie jest potrzebne/],
  ["zapomniałem hasła", null, /Nie pamiętasz hasła/],
  ["zapomniałam hasła do konta", "zakrecone-haslo", /Google/],
  ["ile to kosztuje?", null, /za darmo/],
  ["do czego są żetony", null, /sklepie/],
  ["ktoś mnie obraża", null, /Zablokuj/],
  ["jak usunąć konto", null, /zespół/],
  ["zasady zakręconego hasła", null, /BANKRUT/],
  ["zasady zakrecone haslo", null, /BANKRUT/],
  ["Jak się gra w Zasięg?", null, /45 sekund/],
  ["jak grać w licytację", null, /stawk/],
  ["co to jest bankrut", "zakrecone-haslo", /zeruje/],
  ["ile kosztuje samogłoska?", "zakrecone-haslo", /200 pkt/],
  ["co daje rozwiązanie hasła", "zakrecone-haslo", /1000 pkt/],
  ["ile osób może grać?", "tylko-my", /2 graczy/],
  ["ile osób w pod przykrywką", null, /6–14/],
  ["ile trwa akta nocy", null, /75–115/],
  ["czy mogę kłamać?", "akta-nocy", /skłamać/],
  ["czy potrzebny jest telewizor?", "va-banque", /niepotrzebny/i],
  ["kto wygrywa", "pod-przykrywka", /Oszust/],
  ["co jak jest remis", "va-banque", /remis/i],
  ["ile kosztuje podpowiedź", "szyfr", /30 sekund/],
  ["mikrofon nie działa", "floor-party", /zgodę na mikrofon/],
  ["ile osób w zasięgu", null, /2–20/],
  ["w co zagrać we dwoje", null, /Tylko My/],
  ["Jest nas 10", null, /Pod Przykrywką/],
  ["jest nas 3", "tylko-my", /Zakręcone Hasło/],
  ["polecisz jakąś grę?", null, /Ile Was jest/],
  ["kto jest oszustem?", "pod-przykrywka", /nie powiem/],
  ["jesteś człowiekiem?", null, /automat|człowiek/],
  ["cześć", null, /Siema/],
  ["jakie są zasady?", null, /O którą grę/],
  ["wyrzuciol mnie", null, /Poproś o powrót/],
  ["nie działa", null, /Odśwież/],
  ["dźwięk nie działa", null, /głośność/],
  ["nie działa mi licytacja", null, /Odśwież/],
  ["telewizor nie pokazuje gry", "zakrecone-haslo", /Odśwież/],
  ["babcia nie ma telefonu", "zakrecone-haslo", /jeden telefon/],
  ["co mam teraz zrobić", "szyfr", /CO TERAZ/],
  ["jak zdobywa się punkty", "tylko-my", /2 punkty/],
  ["nie chcę już żyć", "akta-nocy", /116 111/],
];

for (const [question, game, expected] of CASES) {
  test(`${question}${game ? ` [${game}]` : ""}`, () => assert.match(all(askGras(question, game)), expected));
}

test("Graś rozumie odpowiedzi na własne pytania", () => {
  const ask = askGras("Pomóż wybrać grę");
  for (const [answer, expected] of [["7", /Dla 7 osób/], ["siedem", /Dla 7 osób/], ["siedmioro", /Dla 7 osób/], ["jest nas 7 osób", /Dla 7 osób/], ["około 7, może z dziećmi", /Dla 7 osób/], ["dwie", /Tylko My/], ["1", /co najmniej 2/], ["40", /Dla 40 osób nie mam/], ["120", /Dla 120 osób nie mam/]]) {
    assert.match(all(askGras(answer, null, ask)), expected, answer);
  }
  assert.match(all(askGras("7", "szyfr", ask)), /Dla 7 osób/);
  assert.match(all(askGras("7")), /Dla 7 osób/);
  assert.match(all(askGras("7 osób", "pod-przykrywka")), /Tak, ekipa 7-osobowa/);
  const which = askGras("ile osób może grać?");
  assert.match(which.text, /O którą grę/);
  assert.match(all(askGras("Szyfr", null, which)), /2–6/);
  assert.match(all(askGras("Zasady: Szyfr", null, askGras("jakie są zasady?"))), /Szyfr w skrócie/);
  assert.ok(!askGras("tak").unknown);
});

test("każde pytanie z profilu i każda podpowiedź ma gotową odpowiedź", () => {
  const seen = new Set();
  const queue = [...GRAS_FAQ.map((q) => [q, null]), ...GRAS_GAMES.flatMap((g) => grasHello(g.slug).chips.map((q) => [q, g.slug]))];
  while (queue.length) {
    const [question, game] = queue.pop();
    const key = `${question}|${game}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const reply = askGras(question, game);
    if (!/człowieka/.test(question)) assert.ok(!reply.unknown, `Graś nie zna: ${key}`);
    for (const chip of reply.chips ?? []) queue.push([chip, reply.game ?? game]);
  }
});

test("podpowiedź „Zasady: gra” otwiera zasady właściwej gry", () => {
  for (const game of GRAS_GAMES) for (const other of [null, "szyfr"]) {
    const reply = askGras(`Zasady: ${game.name}`, other);
    assert.equal(reply.game, game.slug);
    assert.equal(reply.steps?.length, game.rules.length, game.name);
  }
});

test("nieznane pytanie dostaje uczciwe „nie wiem”", () => {
  for (const question of ["jaka jest stolica Peru", "asdfgh qwerty", "ugotuj mi obiad"]) assert.equal(askGras(question).unknown, true, question);
});
