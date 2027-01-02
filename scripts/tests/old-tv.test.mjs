import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { writeOldTvScript, writeOldTvStyles } from "../old-tv.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "old-tv-"));

test("kopia pliku strony dla starych telewizorów nie zawiera nowego zapisu i zna adres oryginału", () => {
  writeOldTvScript(path.join(dir, "a.js"), "push([document.currentScript,()=>{class A{};let k='x';return{[k]:`1${k}`,...{}}}])", { url: "/_next/static/chunks/a.js" });
  const code = readFileSync(path.join(dir, "a.tv.js"), "utf8");
  assert.doesNotMatch(code, /=>|\bclass A\b|\blet\b|`|\{\[|document\.currentScript/);
  assert.match(code, /"\/_next\/static\/chunks\/a\.js"/);
});

test("kopia stylów ma przedrostki i działającą animację koła", () => {
  const file = path.join(dir, "a.css");
  writeFileSync(file, ".a{display:flex;transition:transform 6s cubic-bezier(.08,.72,.08,1)}");
  writeOldTvStyles(file);
  const code = readFileSync(path.join(dir, "a.tv.css"), "utf8");
  assert.match(code, /-webkit-flex/);
  assert.match(code, /transition:-webkit-transform 6s cubic-bezier\(\.08,\.72,\.08,1\)[;}]/);
});
