import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { availableEvenings, EVENINGS, matchEvenings, peopleLabel } from "../../lib/evenings.ts";
import { DEFAULT_GAME_CARDS } from "../../lib/zagraj-catalog-defaults.ts";
import { bingoBoards, CHARADES, isNewYearSeason, parseNames, shuffle, splitTeams } from "../../lib/party-tools.mjs";

const games = new Map(DEFAULT_GAME_CARDS.map((game) => [game.slug, game]));
const toMinutes = (time) => { const [hours, minutes] = time.split(":").map(Number); return hours * 60 + minutes; };

test("plany pasują do liczby graczy, także gdy prowadzący nie gra", () => {
  for (const evening of EVENINGS) for (const { game: slug } of evening.steps.filter((step) => step.game)) {
    const game = games.get(slug);
    assert.ok(game, `${evening.slug}: brak gry ${slug}`);
    const host = game.tags.includes("wymagany prowadzący") ? 1 : 0;
    assert.ok(evening.minPeople - host >= game.minPlayers, `${evening.slug}: za mało osób na ${game.title}`);
    assert.ok(evening.maxPeople - host <= game.maxPlayers, `${evening.slug}: za dużo osób na ${game.title}`);
  }
});

test("na każdą grę zostaje dość czasu przed następnym punktem", () => {
  for (const evening of EVENINGS) {
    const times = evening.steps.map((step) => toMinutes(step.time));
    assert.deepEqual(times, [...times].sort((a, b) => a - b), evening.slug);
    evening.steps.forEach((step, i) => {
      if (!step.game) return;
      const end = times[i + 1] ?? times[0] + evening.minutes;
      const { minTime, maxTime, title } = games.get(step.game);
      assert.ok(end - times[i] >= (minTime + maxTime) / 2, `${evening.slug}: za mało czasu na ${title}`);
    });
    assert.ok(times.at(-1) - times[0] <= evening.minutes, evening.slug);
  }
});

test("każda liczba osób od 2 do 20 dostaje plan nawet na godzinę", () => {
  for (let people = 2; people <= 20; people += 1) for (const minutes of [60, 120, 600]) for (const mood of ["laugh", "bluff", "think"]) {
    assert.ok(matchEvenings(EVENINGS, people, minutes, mood).length, `${people} osób, ${minutes} min`);
  }
  assert.equal(matchEvenings(EVENINGS, 8, 120, "laugh")[0].slug, "domowka-bez-ciszy-przy-stole");
  assert.equal(matchEvenings(EVENINGS, 2, 60, "laugh")[0].slug, "wieczor-tylko-we-dwoje");
});

test("ukryta lub zapowiedziana gra wyłącza swój plan", () => {
  assert.equal(availableEvenings(DEFAULT_GAME_CARDS).length, EVENINGS.length);
  const changed = DEFAULT_GAME_CARDS.map((game) => game.slug === "szyfr" ? { ...game, isVisible: false } : game.slug === "tylko-my" ? { ...game, status: "soon" } : game);
  const slugs = availableEvenings(changed).map((evening) => evening.slug);
  assert.ok(!slugs.includes("misja-na-kilka-telefonow") && !slugs.includes("wieczor-tylko-we-dwoje"));
  assert.equal(slugs.length, EVENINGS.length - 2);
});

test("adresy i metadane są unikalne i mają rozsądną długość", () => {
  assert.equal(new Set(EVENINGS.map((item) => item.slug)).size, EVENINGS.length);
  assert.equal(new Set(EVENINGS.map((item) => item.seoTitle)).size, EVENINGS.length);
  for (const item of EVENINGS) {
    assert.match(item.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(item.seoTitle.length <= 60, `${item.slug}: tytuł ${item.seoTitle.length}`);
    assert.ok(item.description.length <= 160, `${item.slug}: opis ${item.description.length}`);
    assert.ok(item.lead.includes(item.minPeople === item.maxPeople ? "dwóch osób" : peopleLabel(item)), `${item.slug}: liczba osób we wstępie`);
  }
});

test("narzędzia imprezowe nie gubią osób ani haseł", () => {
  assert.deepEqual(parseNames(" Ola, ,Kuba\nIza "), ["Ola", "Kuba", "Iza"]);
  const [a, b] = splitTeams(shuffle(["a", "b", "c", "d", "e"]));
  assert.deepEqual([...a, ...b].sort(), ["a", "b", "c", "d", "e"]);
  assert.ok(Math.abs(a.length - b.length) <= 1);
  assert.equal(new Set(CHARADES).size, CHARADES.length);
  for (const board of bingoBoards(true)) assert.equal(new Set(board).size, 9);
});

test("sezon sylwestrowy liczy się według czasu polskiego", () => {
  assert.equal(isNewYearSeason(new Date("2026-11-30T23:30:00Z")), true);
  assert.equal(isNewYearSeason(new Date("2027-01-01T12:00:00Z")), true);
  assert.equal(isNewYearSeason(new Date("2027-01-01T23:30:00Z")), false);
});

test("mapa strony zawiera tylko dostępne plany", () => {
  const sitemap = readFileSync(new URL("../../app/sitemap.ts", import.meta.url), "utf8");
  assert.match(sitemap, /getEveningsWithCatalog\(\)/);
  assert.match(sitemap, /\/inspiracje\/wieczor\//);
});

test("plan z grą na wspólnym ekranie przypomina o telewizorze lub laptopie", () => {
  const needsScreen = ["zakrecone-haslo", "floor-party", "co-ludzie-powiedza", "pod-przykrywka"];
  for (const evening of EVENINGS.filter((item) => item.steps.some((step) => needsScreen.includes(step.game)))) {
    assert.ok(evening.checks.some((check) => /telewizor lub laptop/i.test(check)), evening.slug);
  }
});

test("plan nie wymaga prowadzącego, gdy każda jego gra działa też bez niego", () => {
  for (const evening of EVENINGS) {
    const required = evening.steps.some((step) => step.game && games.get(step.game).tags.includes("wymagany prowadzący"));
    if (!required) assert.ok(!evening.checks.some((check) => /^jest (osoba|prowadzący)/i.test(check)), evening.slug);
  }
});
