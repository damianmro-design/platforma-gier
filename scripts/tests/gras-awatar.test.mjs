import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../../lib/gras-avatar.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const gras = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("każdy element ma unikalny identyfikator, który przyjmie baza", () => {
  for (const cat of gras.GRAS_CATEGORIES) {
    const ids = cat.parts.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, `powtórzony identyfikator w ${cat.key}`);
    ids.forEach((id) => assert.match(id, /^[a-z0-9]+$/));
  }
  // Najdłuższy możliwy zapis musi zmieścić się w regule bazy (docs/sql/zagraj-moj-gras.sql).
  const longest = { ...gras.DEFAULT_GRAS };
  for (const cat of gras.GRAS_CATEGORIES) longest[cat.key] = cat.parts.map((p) => p.id).sort((a, b) => b.length - a.length)[0];
  assert.match(gras.encodeGras(longest), /^gras:[a-z0-9.]{3,160}$/);
});

test("Graś zapisany przed dodaniem brwi odczytuje się bez zmian", () => {
  const old = "gras:mint.long.e8b949.lashes.lips.none.freckles.hoops.bowhead.none.scarf.dice.sea";
  const config = gras.decodeGras(old);
  assert.equal(config.brows, "none");
  assert.equal(gras.encodeGras(config), old + ".none.e8b949.e8b949");
  // Zapis z brwiami, ale jeszcze z jednym kolorem.
  assert.equal(gras.encodeGras(gras.decodeGras(old + ".thick")), old + ".thick.e8b949.e8b949");
});

test("zmiana koloru włosów nie rusza zarostu ani brwi", () => {
  const svg = (hairc) => gras.grasAvatarSvg({ ...gras.DEFAULT_GRAS, hair: "none", beard: "walrus", brows: "thick", hairc, beardc: "dc2626", browc: "22c55e" }, { uid: "t" });
  assert.equal(svg("1f1726"), svg("38bdf8"));
  assert.match(svg("1f1726"), /#dc2626/);
  assert.match(svg("1f1726"), /#22c55e/);
});

test("każdy element ma rysunek inny niż brak elementu", () => {
  const base = { ...gras.DEFAULT_GRAS, hat: "none", outfit: "none", item: "none" };
  for (const cat of gras.GRAS_CATEGORIES) {
    const seen = new Map();
    for (const part of cat.parts) {
      const svg = gras.grasAvatarSvg({ ...base, [cat.key]: part.id }, { uid: "t" });
      assert.doesNotMatch(svg, /undefined|NaN/, `${cat.key}.${part.id}`);
      assert.ok(!seen.has(svg), `${cat.key}.${part.id} wygląda jak ${seen.get(svg)}`);
      seen.set(svg, part.id);
    }
  }
});
