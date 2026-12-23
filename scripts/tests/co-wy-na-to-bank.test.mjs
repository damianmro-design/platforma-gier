import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PACKS, bankSql, loadBank, validateBank } from "../co-wy-na-to-bank.mjs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

test("bank ma 150 poprawnych pytań i starcza na pełną grę w każdej paczce", () => {
  const bank = loadBank();
  assert.deepEqual(validateBank(bank), []);
  assert.equal(bank.length, 150);
  for (const pack of PACKS) assert.ok(bank.filter((x) => x.pack === pack).length >= 19, pack);
});

test("plik SQL zgadza się z treścią pytań", () => {
  assert.equal(read("supabase/clp-bank-pytan-dane.sql"), bankSql(loadBank()));
});

test("paczki w wyborze zgadzają się z bankiem", () => {
  const keys = [...read("lib/co-wy-na-to-packs.ts").split("export type ClpPackKey")[0].matchAll(/key: "(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["miks", ...PACKS]);
});

test("tryby gry są te same w aplikacji i w bazie", () => {
  const packs = read("lib/co-wy-na-to-packs.ts");
  const sql = read("supabase/clp-tryb-szybki.sql");
  for (const mode of ["szybki", "wieczor"]) assert.ok(packs.includes(`key: "${mode}"`));
  assert.match(sql, /check \(mode in \('szybki','wieczor'\)\)/);
  for (const key of ["dziesiec_tysiecy", "poranek", "wieczor"]) {
    assert.ok(sql.includes(`''${key}''`), key);
    assert.ok(read("lib/co-ludzie-powiedza.ts").includes(`"${key}"`), key);
  }
});

test("gra nie nazywa odpowiedzi ankietą i nie używa starej nazwy", () => {
  for (const path of ["app/gry/co-wy-na-to/page.tsx", "components/clp-create-form.tsx", "lib/zagraj-game-page-rules.ts", "lib/zagraj-game-page-intros.ts", "lib/zagraj-game-page-seo.ts",
    ...["game-client", "final", "round3", "round4", "round7"].map((x) => `app/gra/co-ludzie-powiedza/[code]/${x}.tsx`)]) {
    assert.doesNotMatch(read(path), /ankiet|ludzie\s*(<br \/>)?\s*powiedz(ą|a\?)/i, path);
  }
});
