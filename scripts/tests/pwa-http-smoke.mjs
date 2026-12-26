// Test the build as served by the existing local CI process. Never use a remote origin.
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3100";
const get = (path) => fetch(base + path, { signal: AbortSignal.timeout(10000), redirect: "error" });

const guide = await get("/aplikacja");
assert.equal(guide.status, 200);
const html = await guide.text();
assert.match(html, /iPhone i iPad/);
assert.match(html, /Android/);
assert.match(html, /href="\/tv"/);
const manifestPath = html.match(/<link[^>]*rel="manifest"[^>]*href="([^"]+)"/)?.[1];
assert.ok(["/manifest.json", "/manifest.webmanifest"].includes(manifestPath), "missing same-origin manifest link");

const response = await get(manifestPath);
assert.equal(response.status, 200);
assert.match(response.headers.get("content-type") ?? "", /application\/(?:manifest\+)?json/i);
const manifest = await response.json();
assert.equal(manifest.display, "standalone");
assert.equal(manifest.start_url, "/");
assert.equal(manifest.scope, "/");
for (const icon of manifest.icons) {
  assert.match(icon.src, /^\/pwa\/icon-[\w-]+\.png$/);
  const image = await get(icon.src);
  assert.equal(image.status, 200);
  assert.match(image.headers.get("content-type") ?? "", /image\/png/);
  const bytes = Buffer.from(await image.arrayBuffer());
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20), icon.sizes);
}

const worker = await get("/zagraj-sw.js");
assert.equal(worker.status, 200);
assert.match(worker.headers.get("content-type") ?? "", /javascript/);
assert.match(worker.headers.get("cache-control") ?? "", /no-store/);
assert.match(await worker.text(), /addEventListener\("fetch"/);

const tv = await get("/tv");
assert.equal(tv.status, 200);
assert.match(await tv.text(), /data-tv-stage/);
const code = await get("/tv/kod");
assert.equal(code.status, 200);
assert.match(await code.text(), /Wpisz kod gry z telefonu/);
console.log("LOCAL PWA/TV HTTP: PASS, manifest, three icons, worker, guide, TV and code pad");
