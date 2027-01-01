import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MAX_PHRASES, parseCustomPhrases, PHRASE_MAX, TOPIC_MAX } from "../../lib/wlasne-hasla.ts";
import { ZH_ALPHABET } from "../../lib/zakrecone-haslo.ts";
import { getTylkoMySequence, TYLKO_MY_MAX_SCORE, TYLKO_MY_QUESTION_COUNT } from "../../lib/tylko-my.ts";
import { cleanTmPack, TM_PACKS, VALENTINE_POOLS } from "../../lib/tylko-my-packs.ts";
import { cleanReferral } from "../../lib/polecenie.ts";
import { HIDE_CODE_ATTRIBUTE } from "../../lib/hide-room-code.ts";

test("własne hasła: porządkuje zapis i pomija puste pola", () => {
  assert.deepEqual(parseCustomPhrases("  urodziny   Kasi ", ["Kasia  zawsze się spóźnia", "", " Wakacje – 2026! "]), {
    topic: "URODZINY KASI", phrases: ["KASIA ZAWSZE SIĘ SPÓŹNIA", "WAKACJE - 2026!"],
  });
  assert.equal(parseCustomPhrases("", ["sernik cioci"]).topic, "O NAS");
});

test("własne hasła: odrzuca to, czego plansza nie pokaże", () => {
  for (const values of [[], ["", " "], ["Viva Kasia"], ["abc"], ["kasia@tomek"], ["Łódź", "łódź"], ["a".repeat(PHRASE_MAX + 1)], Array(MAX_PHRASES + 1).fill("kasia")]) {
    assert.ok("error" in parseCustomPhrases("", values), JSON.stringify(values));
  }
  assert.ok("error" in parseCustomPhrases("a".repeat(TOPIC_MAX + 1), ["sernik"]));
  for (const letter of ZH_ALPHABET) assert.ok("phrases" in parseCustomPhrases("", [letter.repeat(4)]), letter);
});

test("walentynkowa paczka daje pełną grę z tą samą punktacją", () => {
  const ids = Object.values(VALENTINE_POOLS).flat().map((question) => question.id);
  assert.equal(new Set(ids).size, ids.length);
  const classic = getTylkoMySequence("ABC234");
  const valentine = getTylkoMySequence("ABC234", "walentynki");
  assert.deepEqual(getTylkoMySequence("ABC234", "klasyczna"), classic);
  assert.equal(valentine.length, TYLKO_MY_QUESTION_COUNT);
  assert.equal(valentine.reduce((sum, question) => sum + question.points, 0), TYLKO_MY_MAX_SCORE);
  const shape = ({ round, roundLabel, eyebrow, type, subject, points, options }) => ({ round, roundLabel, eyebrow, type, subject, points, options: options?.length });
  assert.deepEqual(valentine.map(shape), classic.map(shape));
  assert.ok(valentine.every((question) => question.id.startsWith("val-")));
});

test("klucze paczek zgadzają się z bazą", () => {
  const sql = readFileSync("supabase/tylko-my-paczki.sql", "utf8");
  for (const { key } of TM_PACKS) assert.ok(sql.includes(`'${key}'`), key);
  assert.equal(cleanTmPack("cokolwiek"), "klasyczna");
});

test("kod polecenia: tylko poprawny format", () => {
  assert.equal(cleanReferral(" abcd2345 "), "ABCD2345");
  for (const value of [null, "", "ABCD234", "ABCD2340", "<script>"]) assert.equal(cleanReferral(value), "");
});

test("ukrywanie kodu działa w poczekalni i na telewizorze", () => {
  assert.ok(readFileSync("app/globals.css", "utf8").includes(`html[${HIDE_CODE_ATTRIBUTE}] .kod-pokoju`));
  for (const file of ["app/pokoj/[code]/page.tsx", "app/pokoj/[code]/lobby-client.tsx", "components/tv/tv-lobby.tsx"]) {
    assert.ok(readFileSync(file, "utf8").includes("kod-pokoju"), file);
  }
});
