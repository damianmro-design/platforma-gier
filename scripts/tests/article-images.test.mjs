import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { ARTICLE_IMAGE_HEIGHT, ARTICLE_IMAGE_WIDTH, parseArticleImage } from "../../lib/article-images.mjs";

test("obrazek w artykule: opis, plik i podpis", () => {
  assert.deepEqual(parseArticleImage('![Dwa telefony](/artykuly/gry-dla-par-szyfr.webp "Każde widzi co innego.")'), {
    alt: "Dwa telefony", src: "/artykuly/gry-dla-par-szyfr.webp", caption: "Każde widzi co innego.",
  });
  assert.equal(parseArticleImage("![Opis](/artykuly/a.webp)")?.caption, "");
});

test("obrazek: odrzuca obce adresy, brak opisu i zwykły tekst", () => {
  for (const line of ["![x](https://example.com/a.webp)", "![x](//example.com/a.webp)", "![x](/artykuly/../a.webp)", "![](/artykuly/a.webp)", "![x](/artykuly/a.svg)", "Zwykły akapit"]) {
    assert.equal(parseArticleImage(line), null, line);
  }
});

test("pliki w public/artykuly mają wymiar z kodu i są lekkie", () => {
  const dir = new URL("../../public/artykuly/", import.meta.url);
  for (const name of readdirSync(dir)) {
    const file = readFileSync(new URL(name, dir));
    assert.equal(file.toString("latin1", 12, 16), "VP8 ", name);
    assert.equal(file.readUInt16LE(26) & 0x3fff, ARTICLE_IMAGE_WIDTH, name);
    assert.equal(file.readUInt16LE(28) & 0x3fff, ARTICLE_IMAGE_HEIGHT, name);
    assert.ok(file.length < 150_000, name);
  }
});
