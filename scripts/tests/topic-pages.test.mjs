import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { GAME_LINKS, TOPIC_LINKS } from "../../lib/game-links.ts";
import { DEFAULT_GAME_CARDS } from "../../lib/zagraj-catalog-defaults.ts";

const file = (href) => href.startsWith("/gry/") ? `app${href}/page.tsx` : `app/(gry-tematyczne)${href}/page.tsx`;

test("każdy link do gry i tematu w stopce prowadzi do istniejącej strony", () => {
  assert.equal(GAME_LINKS.length, DEFAULT_GAME_CARDS.length);
  for (const { href } of [...GAME_LINKS, ...TOPIC_LINKS]) assert.ok(existsSync(file(href)), href);
});

test("strony tematyczne i strony gier mają adres kanoniczny i trafiają do mapy strony", () => {
  const sitemap = readFileSync("app/sitemap.ts", "utf8");
  assert.match(sitemap, /TOPIC_LINKS\.map/);
  for (const href of [...TOPIC_LINKS.map((link) => link.href), "/gry/zasieg", "/gry/polowanie-na-milionera"]) {
    const page = readFileSync(file(href), "utf8");
    assert.ok(page.includes(`canonical: "${href}"`), href);
    const [title, description] = ["title", "description"].map((key) => page.match(new RegExp(`const ${key} = "(.+)";`))[1]);
    assert.ok(title.length <= 60, `${href}: tytuł ${title.length}`);
    assert.ok(description.length <= 160, `${href}: opis ${description.length}`);
    if (href.startsWith("/gry/")) assert.ok(sitemap.includes(`"${href}"`), href);
  }
});

test("strony tematyczne wskazują tylko gry z katalogu, które pasują do tematu", () => {
  const games = new Map(DEFAULT_GAME_CARDS.map((game) => [game.slug, game]));
  for (const { href } of TOPIC_LINKS) {
    const slugs = [...readFileSync(file(href), "utf8").matchAll(/\{ slug: "([^"]+)"/g)].map((match) => match[1]);
    assert.ok(slugs.length >= 4, href);
    for (const slug of slugs) assert.ok(games.has(slug), slug);
  }
});
