import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (path) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const manifest = JSON.parse(read("app/manifest.json"));
const worker = read("public/zagraj-sw.js");
const origin = "https://zagraj.fun";

test("manifest has same-origin URLs, standalone mode, Polish brand and valid PNG icon sizes", () => {
  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.lang, "pl");
  assert.equal(manifest.short_name, "zaGRAj");
  for (const [size, purpose] of [[192, "any"], [512, "any"], [512, "maskable"]]) {
    const icon = manifest.icons.find((i) => i.sizes === size + "x" + size && i.purpose === purpose);
    assert.ok(icon);
    assert.equal(icon.type, "image/png");
    assert.ok(icon.src.startsWith("/pwa/"));
    const bytes = readFileSync(new URL("../../public" + icon.src, import.meta.url));
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
});

function workerHarness(fetchImpl) {
  let listener;
  runInNewContext(worker, {
    self: { location: { origin }, addEventListener(type, cb) { assert.equal(type, "fetch"); listener = cb; } },
    URL, Response, fetch: fetchImpl,
  });
  assert.equal(typeof listener, "function");
  return ({ url = origin + "/", method = "GET", mode = "navigate" } = {}) => {
    let result;
    listener({ request: { url, method, mode }, respondWith(promise) { result = promise; } });
    return result;
  };
}

test("online homepage keeps the original response; offline returns a non-cacheable notice", async () => {
  const page = new Response("live homepage", { status: 200 });
  const online = workerHarness(async () => page);
  assert.equal(await online(), page);

  const redirected = new Response(null, { status: 302, headers: { Location: "/tv" } });
  assert.equal(await workerHarness(async () => redirected)(), redirected);

  const offline = workerHarness(async () => { throw new Error("offline"); });
  const response = await offline();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(await response.text(), /Brak połączenia z internetem/);
});

test("worker does not intercept game state, auth, referral links, TV, files or other origins", () => {
  const simulate = workerHarness(async () => { throw new Error("should not fetch"); });
  const urls = ["/api/rooms", "/auth/callback", "/login", "/profil", "/admin", "/tv", "/pokoj/ABCD",
    "/gra/szyfr/ABCD", "/pilot/ABCD", "/ekran/gra/ABCD", "/wiadomosci", "/sklep", "/aplikacja",
    "/?ref=abc", "/?wersja=pelna", "/_next/static/main.js", "/manifest.webmanifest"];
  for (const path of urls) assert.equal(simulate({ url: origin + path }), undefined, path);
  assert.equal(simulate({ url: "https://zasieg.zagraj.fun/" }), undefined);
  assert.equal(simulate({ method: "POST" }), undefined);
  assert.equal(simulate({ mode: "cors" }), undefined);
  assert.doesNotMatch(worker, /\bcaches\s*\.|\bskipWaiting\s*\(|\bclients\.claim\s*\(/);
});

test("install UI and registration remain separate from play and use the existing TV route", () => {
  const layout = read("app/layout.tsx");
  const home = read("app/home-client.tsx");
  const panel = read("components/pwa-install.tsx");
  const guide = read("app/aplikacja/page.tsx");
  assert.match(layout, /<PwaProvider>\{children\}<\/PwaProvider>/);
  assert.match(layout, /appleWebApp:/);
  assert.match(home, /href="\/aplikacja"/);
  assert.match(home, /href="\/tv"/);
  assert.match(panel, /pathname !== "\/" && pathname !== "\/aplikacja"/);
  assert.match(panel, /isTvBrowser\(navigator.userAgent\)/);
  assert.match(panel, /navigator\.serviceWorker\.register\("\/zagraj-sw\.js"/);
  assert.match(panel, /beforeinstallprompt/);
  assert.match(panel, /onClick=\{\(\) => void install\(\)\}/);
  assert.match(guide, /iPhone i iPad/);
  assert.match(guide, /Android/);
  assert.match(guide, /href="\/tv"/);
  assert.match(read("next.config.ts"), /source: "\/zagraj-sw\.js"/);
});
