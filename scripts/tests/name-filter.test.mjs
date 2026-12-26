import test from "node:test";
import assert from "node:assert/strict";
import { isTextClean } from "../../lib/name-filter.mjs";
import { checkPlayerNames } from "../../lib/zakrecone-haslo-names.mjs";

test("zwykłe imiona przechodzą", () => {
  for (const name of ["Kasia", "Zosia", "Paweł", "Michał", "Kurier", "Pizza", "Sebastian", "Dziewczynka", "Krzysztof", "Łukasz", ""]) {
    assert.equal(isTextClean(name), true, name);
  }
});

test("wulgaryzmy i obejścia są blokowane", () => {
  for (const name of ["kurwa", "K.u.r.w.a", "huj123", "Jebać", "PIZDA", "fuuuck", "Hitler", "k u r w a"]) {
    assert.equal(isTextClean(name), false, name);
  }
});

test("tryb TV odrzuca wulgarne imię", () => {
  const result = checkPlayerNames(["Ola", "Kuba", "kurwa"], 3, 12);
  assert.equal(result.ok, false);
});
