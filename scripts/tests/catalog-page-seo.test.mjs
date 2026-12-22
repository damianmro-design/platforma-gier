import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const defaults = read("lib/zagraj-game-page-seo.ts");
const reader = read("lib/zagraj-public-page-seo.ts");
const editor = read("app/admin/gry/page.tsx");
const type = read("lib/zagraj-catalog-defaults.ts");
const migration = read("supabase/zagraj-catalog-page-seo.sql");
const sitemap = read("app/sitemap.ts");
const robots = read("app/robots.ts");
const slugs = ["akta-nocy","co-ludzie-powiedza","pod-przykrywka","szyfr",
  "tylko-my","va-banque","zakrecone-haslo"];

test("seven original SEO titles and descriptions remain available as fallback", () => {
  for (const slug of slugs) {
    const page = read(`app/${({"va-banque":"gry/licytacja","co-ludzie-powiedza":"gry/co-wy-na-to"})[slug] ?? "gry/"+slug}/page.tsx`);
    assert.ok(defaults.includes(`"${slug}": {`), slug);
    assert.ok(page.includes(`getPublishedGamePageMetadata("${slug}")`), slug);
    assert.match(page, /export async function generateMetadata\(\): Promise<Metadata>/);
    assert.doesNotMatch(page, /export const metadata:/);
    assert.match(page, /export default/);
    assert.match(page, /<GamePageCmsIntro/);
    assert.match(page, /<GamePageCmsSections/);
  }
  assert.match(reader, /getPublishedGameCard\(slug\)/);
  assert.match(reader, /GAME_PAGE_SEO_FALLBACK\[slug\]/);
  assert.match(reader, /alternates: \{ canonical \}/);
  assert.match(reader, /openGraph: \{ title, description, url: canonical/);
  assert.match(reader, /twitter: \{ card: "summary", title, description \}/);
  assert.doesNotMatch(reader, /dangerouslySetInnerHTML|innerHTML/);
});

test("SEO editor accepts only copy, with original reset and fixed canonical URL", () => {
  assert.match(type, /pageSeo\?: CatalogPageSeo \| null/);
  assert.match(editor, /setSeoField\(key:/);
  assert.match(editor, /maxLength=\{70\}/);
  assert.match(editor, /maxLength=\{180\}/);
  assert.match(editor, /Wczytaj oryginalne SEO do edycji/);
  assert.match(editor, /Przywróć oryginalne SEO/);
  assert.match(editor, /https:\/\/zagraj\.fun\/gry\/\{chosen\.slug\}/);
  assert.match(editor, /if \(kind === "publish"\) announceCatalogPublication/);
  assert.match(migration, /INVALID_PAGE_SEO_GAME/);
  assert.match(migration, /INVALID_PAGE_SEO_SCHEMA/);
  assert.match(migration, /INVALID_PAGE_SEO_COPY/);
  assert.match(migration, /jsonb_object_keys\(page_seo\)\)<>2/);
  assert.match(migration, /'pageSeo',page_seo/);
  assert.match(migration, /'pageSeo', coalesce\(h.payload->'pageSeo','null'::jsonb\)/);
  assert.match(migration, /GAME_EDIT_FORBIDDEN/);
  assert.match(migration, /CATALOG_REVISION_CONFLICT/);
  assert.match(migration, /catalog\.draft\.save/);
});

test("sitemap is restricted to the live visible catalog and robots references it", () => {
  assert.match(sitemap, /getPublishedGameCard\(slug\)/);
  assert.match(sitemap, /cards\.filter\(\(\{\s*card\s*\}\)\s*=>\s*card\s*&&\s*card\.isVisible\s*&&\s*!card\.external\s*&&\s*card\.status\s*!==\s*"soon"/);
  assert.match(sitemap, /getPublishedArticles\(\)/);
  assert.match(sitemap, /articles\.length\s*\?/);
  assert.match(sitemap, /if\s*\(!matching\.length\)\s*return\s*\[\]/);
  assert.match(sitemap, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(sitemap, /DEFAULT_GAME_CARDS/);
  assert.match(robots, /sitemap: `\$\{SITE_URL\}\/sitemap\.xml`/);
  assert.match(readFileSync("lib/site-url.ts", "utf8"), /SITE_URL = "https:\/\/www\.zagraj\.fun"/);
  // Room invitations must stay fetchable for link previews; noindex comes from the X-Robots-Tag header.
  assert.match(robots, /disallow: \["\/api\/", "\/gra\/"\]/);
  assert.match(readFileSync("next.config.ts", "utf8"), /source: "\/pokoj\/:path\*", headers: \[\.\.\.noStore, \.\.\.noIndex\]/);
});
