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
  const keys = [...read("lib/co-wy-na-to-packs.ts").matchAll(/key: "(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["miks", ...PACKS]);
});

test("gra nie nazywa odpowiedzi ankietą i nie używa starej nazwy", () => {
  for (const path of ["app/gry/co-wy-na-to/page.tsx", "lib/zagraj-game-page-rules.ts", "lib/zagraj-game-page-intros.ts", "lib/zagraj-game-page-seo.ts",
    ...["game-client", "final", "round3", "round4", "round7"].map((x) => `app/gra/co-ludzie-powiedza/[code]/${x}.tsx`)]) {
    assert.doesNotMatch(read(path), /ankiet|ludzie\s*(<br \/>)?\s*powiedz(ą|a\?)/i, path);
  }
});
