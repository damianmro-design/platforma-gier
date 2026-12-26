import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectInstallDevice } from "../../lib/install-device.mjs";

const cases = [
  ["iPhone Safari", "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1", "iPhone", 5, "ios"],
  ["iPad desktop mode", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15", "MacIntel", 5, "ios"],
  ["Mac Safari", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15", "MacIntel", 0, "computer"],
  ["Android phone", "Mozilla/5.0 (Linux; Android 16; Pixel) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36", "Linux armv8l", 5, "android"],
  ["Android tablet", "Mozilla/5.0 (Linux; Android 15; Tablet) Chrome/130 Safari/537.36", "Linux", 10, "android"],
  ["Samsung Tizen", "Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 Chrome/94 TV Safari/537.36", "Linux", 0, "tv"],
  ["LG webOS", "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/94", "Linux", 0, "tv"],
  ["Android TV APK UA", "Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36 Android TV", "Linux", 0, "tv"],
  ["Google TV", "Mozilla/5.0 (Linux; Android 14; Google TV) Chrome/120", "Linux", 0, "tv"],
  ["Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130", "Win32", 0, "computer"],
  ["Unknown", "", "", 0, "unknown"],
];
for (const [label, ua, platform, touch, expected] of cases) {
  test(label, () => assert.equal(detectInstallDevice(ua, platform, touch), expected));
}

test("all instructions available regardless of device and no temporary development artifact links", () => {
  const page = readFileSync(new URL("../../app/aplikacja/page.tsx", import.meta.url), "utf8");
  const guide = readFileSync(new URL("../../components/install-device-guide.tsx", import.meta.url), "utf8");
  for (const id of ["iphone", "android", "komputer", "telewizor"]) {
    assert.match(page, new RegExp('id="' + id + '"'));
    assert.match(guide, new RegExp('anchor: "#' + id + '"'));
  }
  assert.match(page, /Apple TV \/ AirPlay/);
  assert.match(page, /href="\/tv"/);
  assert.doesNotMatch(page + guide, /github\.com|actions\/runs|\.apk\b|\.ipk\b|\.wgt\b/);
  assert.doesNotMatch(guide, /localStorage|sessionStorage|fetch\(/);
});
