import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { chromium, webkit } from "playwright";

// This suite is deliberately incapable of targeting a remote deployment.
const base = "http://127.0.0.1:3100";
const out = "artifacts/pwa-ui";
await mkdir(out, { recursive: true });

async function ready() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base + "/aplikacja", { signal: AbortSignal.timeout(2000) });
      if (r.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error("Local Next.js app didn't start");
}
await ready();

async function safeContext(browser, options = {}, origin = base) {
  const context = await browser.newContext(options);
  // No logins, rooms, external game navigation or analytics. This suite is read-only.
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || !["GET", "HEAD"].includes(request.method())) return route.abort();
    return route.continue();
  });
  return context;
}

// Browser offline emulation may not disconnect a service worker's own fetch.
// Use a loopback-only proxy which can drop real TCP connections instead.
async function disconnectableProxy() {
  let disconnected = false;
  const server = createServer((req, res) => {
    if (disconnected) { req.socket.destroy(); return; }
    if (!["GET", "HEAD"].includes(req.method) || !req.url?.startsWith("/") || req.url.startsWith("//")) {
      res.writeHead(405); res.end(); return;
    }
    const target = new URL(req.url, base);
    if (target.origin !== base) { res.writeHead(403); res.end(); return; }
    const upstream = httpRequest(target, { method: req.method, headers: { ...req.headers, host: target.host } }, response => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    });
    upstream.on("error", () => res.destroy());
    req.on("aborted", () => upstream.destroy());
    res.on("close", () => upstream.destroy());
    upstream.end();
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    disconnect() { disconnected = true; server.closeAllConnections(); },
    reconnect() { disconnected = false; },
    async close() {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
        server.closeAllConnections();
      });
    },
  };
}

const failures = [];
async function scenario(label, run) {
  try {
    await run();
    console.log("PASS:", label);
  } catch (error) {
    failures.push(label);
    console.error("FAIL:", label, error);
  }
}

async function guide(page, origin = base) {
  const response = await page.goto(origin + "/aplikacja", { waitUntil: "domcontentloaded" });
  assert.equal(response.status(), 200);
  await page.getByRole("heading", { name: "zaGRAj zawsze pod ręką." }).waitFor();
  await page.getByRole("heading", { name: "iPhone i iPad" }).waitFor();
  await page.getByRole("heading", { name: "Android", exact: true }).waitFor();
  await page.getByRole("link", { name: "Przejdź do zaGRAj TV" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const icon = document.querySelector('main img[src="/pwa/icon-192.png"]');
    return icon?.complete && icon.naturalWidth === 192;
  });
  const result = await page.evaluate(() => {
    const main = document.querySelector("main");
    const viewport = document.documentElement.clientWidth;
    const rect = main.getBoundingClientRect();
    return {
      viewport,
      scrollWidth: document.documentElement.scrollWidth,
      mainWidth: main.scrollWidth,
      mainClientWidth: main.clientWidth,
      left: rect.left,
      right: rect.right,
    };
  });
  assert.ok(result.scrollWidth <= result.viewport + 2, JSON.stringify(result));
  assert.ok(result.mainWidth <= result.mainClientWidth + 2, JSON.stringify(result));
  assert.ok(result.left >= -2 && result.right <= result.viewport + 2, JSON.stringify(result));
}

const profiles = [
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

for (const [label, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch({ headless: true });
  try {
    for (const viewport of profiles) {
      await scenario(label + " mobile guide " + viewport.width + "px", async () => {
        const context = await safeContext(browser, { viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
        const page = await context.newPage();
        try {
          await guide(page);
          assert.equal(await page.getByRole("navigation", { name: "Nawigacja aplikacji" }).count(), 0);
          await page.screenshot({ path: out + "/" + label + "-" + viewport.width + ".png", fullPage: true });
        } finally { await context.close(); }
      });
    }

    if (label === "webkit") {
      for (const [platform, userAgent, browserPlatform, touchPoints, anchor, title] of [
        ["ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1", "iPhone", 5, "#iphone", "iPhone / iPad"],
        ["ios", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15", "MacIntel", 5, "#iphone", "iPhone / iPad"],
      ]) {
        await scenario("WebKit install recommendation " + browserPlatform, async () => {
          const context = await safeContext(browser, { viewport: profiles[1], userAgent, isMobile: true, hasTouch: true });
          try {
            await context.addInitScript(({ browserPlatform, touchPoints }) => {
              Object.defineProperty(navigator, "platform", { configurable: true, value: browserPlatform });
              Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: touchPoints });
            }, { browserPlatform, touchPoints });
            const page = await context.newPage();
            await guide(page);
            const recommendation = page.getByTestId("recommended-device");
            await recommendation.waitFor();
            assert.equal(await recommendation.getAttribute("data-device"), platform);
            await recommendation.getByRole("link", { name: title, exact: true }).click();
            await page.waitForFunction(hash => location.hash === hash, anchor);
            assert.equal(await page.locator(anchor).count(), 1);
          } finally { await context.close(); }
        });
      }
    }

    if (label === "chromium") {
      for (const [platform, userAgent, anchor, title, viewport] of [
        ["android", "Mozilla/5.0 (Linux; Android 16; Pixel) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36", "#android", "Android", profiles[1]],
        ["computer", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130", "#komputer", "Komputer", { width: 1280, height: 800 }],
        ["tv", "Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 Chrome/94 TV Safari/537.36", "#telewizor", "Telewizor", { width: 1280, height: 720 }],
      ]) {
        await scenario("Chromium install recommendation " + platform, async () => {
          const context = await safeContext(browser, { viewport, userAgent });
          const page = await context.newPage();
          try {
            await guide(page);
            const recommendation = page.getByTestId("recommended-device");
            await recommendation.waitFor();
            assert.equal(await recommendation.getAttribute("data-device"), platform);
            const menu = page.getByRole("navigation", { name: "Wybierz urządzenie" });
            assert.equal(await menu.getByRole("link").count(), 4);
            await menu.getByRole("link", { name: title, exact: true }).click();
            await page.waitForFunction(hash => location.hash === hash, anchor);
            assert.equal(await page.locator(anchor).count(), 1);
            if (platform === "tv") {
              await page.getByRole("link", { name: "Otwórz tryb telewizora" }).waitFor();
              assert.equal(await page.getByText("Zainstaluj aplikację z menu swojej przeglądarki", { exact: false }).count(), 0);
            }
            await page.getByRole("heading", { name: "Apple TV / AirPlay" }).waitFor();
            assert.equal(await page.locator('a[href*="actions/runs"]').count(), 0);
          } finally { await context.close(); }
        });
      }
    }


    await scenario(label + " standalone pilot back navigation without room mutation", async () => {
      const context = await safeContext(browser, { viewport: profiles[1], isMobile: true, hasTouch: true });
      const roomPath = "/pilot/PWTX?kod=1";
      let mutations = 0;
      let mockReads = 0;
      try {
        // Mock this one resource at the client's fetch boundary. WebKit may
        // route requests through a registered service worker without exposing
        // them to Playwright's network routing, so do not depend on route.fulfill.
        await context.exposeBinding("__recordPilotRequest", (_source, method) => {
          if (method === "GET") mockReads++;
          else mutations++;
        });
        await context.addInitScript(() => {
          Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
          const originalFetch = window.fetch.bind(window);
          window.fetch = async (input, init) => {
            const url = new URL(input instanceof Request ? input.url : input, location.href);
            if (url.origin !== location.origin || url.pathname !== "/api/pilot/PWTX") return originalFetch(input, init);
            const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
            await window.__recordPilotRequest(method);
            if (method !== "GET") throw new Error("Fake pilot is read-only");
            return new Response(JSON.stringify({ status: "lobby", game: null }), { headers: { "Content-Type": "application/json" } });
          };
        });
        // Defense in depth: no real request for this fictitious room.
        await context.route(base + "/api/pilot/PWTX", route => route.abort());
        const page = await context.newPage();
        const nav = page.getByRole("navigation", { name: "Nawigacja aplikacji" });
        const back = nav.getByRole("button", { name: "Wstecz", exact: true });
        const home = nav.getByRole("button", { name: "Strona główna", exact: true });
        await guide(page);
        await nav.waitFor();
        await page.goto(base + "/gry/zakrecone-haslo", { waitUntil: "domcontentloaded" });
        await back.waitFor();
        await page.goto(base + roomPath, { waitUntil: "domcontentloaded" });
        try {
          await page.getByRole("heading", { name: "Kto dziś gra?" }).waitFor();
        } catch (error) {
          console.error("Pilot fixture:", { mockReads, mutations, body: (await page.locator("body").innerText()).slice(0, 400) });
          await page.screenshot({ path: out + "/" + label + "-pilot-failed.png" });
          throw error;
        }
        assert.ok(mockReads > 0, "Pilot read-only fixture was used");
        await back.waitFor();
        const geometry = await page.evaluate(() => {
          const nav = document.querySelector(".pwa-navigation").getBoundingClientRect();
          const panel = document.querySelector(".pilot-shell").getBoundingClientRect();
          return { navBottom: nav.bottom, panelTop: panel.top, width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth };
        });
        assert.ok(geometry.panelTop >= geometry.navBottom - 1, JSON.stringify(geometry));
        assert.ok(geometry.scrollWidth <= geometry.width + 2, JSON.stringify(geometry));
        const firstName = page.getByRole("textbox", { name: "Gracz 1", exact: true });
        await firstName.fill("Test");
        await firstName.blur();
        await page.screenshot({ path: out + "/" + label + "-standalone-pilot.png" });
        page.once("dialog", async dialog => { assert.equal(dialog.type(), "confirm"); await dialog.dismiss(); });
        await back.click();
        assert.equal(new URL(page.url()).pathname, "/pilot/PWTX");
        assert.equal(await firstName.inputValue(), "Test");
        assert.equal(mutations, 0);
        page.once("dialog", async dialog => { assert.equal(dialog.type(), "confirm"); await dialog.accept(); });
        await back.click();
        await page.waitForURL(base + "/gry/zakrecone-haslo");
        await back.click();
        await page.waitForURL(base + "/aplikacja");
        await home.click();
        await page.waitForURL(base + "/");
        await nav.waitFor({ state: "hidden" });
        const remembered = await page.evaluate(() => JSON.parse(sessionStorage.getItem("zagraj_pwa_navigation_v1") ?? "[]"));
        assert.ok(!JSON.stringify(remembered).includes("PWTX"));
        assert.equal(mutations, 0);
      } finally { await context.close(); }
    });

    await scenario(label + " standalone direct link fallback and TV exclusion", async () => {
      const context = await safeContext(browser, { viewport: profiles[1], isMobile: true, hasTouch: true });
      try {
        await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { configurable: true, value: true }));
        const page = await context.newPage();
        await guide(page);
        const nav = page.getByRole("navigation", { name: "Nawigacja aplikacji" });
        await nav.getByRole("button", { name: "Wstecz", exact: true }).click();
        await page.waitForURL(base + "/");
        await nav.waitFor({ state: "hidden" });
        await page.goto(base + "/tv", { waitUntil: "domcontentloaded" });
        await page.locator("[data-tv-stage]").waitFor();
        assert.equal(await nav.count(), 0);
      } finally { await context.close(); }
    });

    if (label === "webkit") {
      await scenario("WebKit simulated standalone status", async () => {
        const context = await safeContext(browser, { viewport: profiles[1], isMobile: true, hasTouch: true });
        try {
          await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { configurable: true, value: true }));
          const page = await context.newPage();
          await guide(page);
          await page.getByText("Korzystasz już z aplikacji zaGRAj.", { exact: true }).waitFor();
        } finally { await context.close(); }
      });
    }

    if (label === "chromium") {
      await scenario("Chromium real service worker, simulated install prompt and offline root", async () => {
        const proxy = await disconnectableProxy();
        let context;
        try {
          context = await safeContext(browser, { viewport: profiles[1], isMobile: true, hasTouch: true }, proxy.origin);
          const page = await context.newPage();
          await guide(page, proxy.origin);
          await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration("/"))?.active));
          // Browser installation UI itself is not automatable: exercise the page's actual event handler.
          await page.evaluate(() => {
            window.__testPromptCalls = 0;
            const event = new Event("beforeinstallprompt", { cancelable: true });
            Object.defineProperties(event, {
              prompt: { value: async () => { window.__testPromptCalls++; } },
              userChoice: { value: Promise.resolve({ outcome: "dismissed" }) },
            });
            window.dispatchEvent(event);
          });
          await page.getByRole("button", { name: "Zainstaluj zaGRAj", exact: true }).click();
          await page.getByText("Możesz wrócić do instalacji później, korzystając z menu przeglądarki.", { exact: true }).waitFor();
          assert.equal(await page.evaluate(() => window.__testPromptCalls), 1);
          await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
          await page.getByText("Aplikacja została zainstalowana. Otwórz ją z ekranu głównego.", { exact: true }).waitFor();

          await page.goto(proxy.origin + "/", { waitUntil: "domcontentloaded" });
          await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
          assert.deepEqual(await page.evaluate(() => caches.keys()), []);
          proxy.disconnect();
          try {
            const response = await page.reload({ waitUntil: "domcontentloaded" });
            assert.equal(response.status(), 503);
            assert.equal(response.fromServiceWorker(), true);
            await page.getByRole("heading", { name: "Brak połączenia z internetem" }).waitFor();
          } finally { proxy.reconnect(); }
          const recovered = await page.reload({ waitUntil: "domcontentloaded" });
          assert.equal(recovered.status(), 200);
          await page.getByRole("link", { name: "Zainstaluj na telefonie" }).first().waitFor();
        } finally {
          if (context) await context.close();
          await proxy.close();
        }
      });

      for (const viewport of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 3840, height: 2160 }]) {
        await scenario("Chromium TV " + viewport.width + "x" + viewport.height, async () => {
          const context = await safeContext(browser, {
            viewport,
            userAgent: "Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 Chrome/94.0.4606.31 TV Safari/537.36",
          });
          try {
            const page = await context.newPage();
            await page.goto(base + "/", { waitUntil: "domcontentloaded" });
            assert.equal(new URL(page.url()).pathname, "/tv");
            await page.waitForFunction(() => document.activeElement?.hasAttribute("data-autofocus"));
            const geometry = await page.locator("[data-tv-stage]").boundingBox();
            assert.ok(geometry && Math.abs(geometry.width - viewport.width) < 3 && Math.abs(geometry.height - viewport.height) < 3, JSON.stringify(geometry));
            const initial = await page.evaluate(() => document.activeElement.textContent);
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(value => document.activeElement.textContent !== value, initial);
            await page.keyboard.press("ArrowLeft");
            await page.waitForFunction(value => document.activeElement.textContent === value, initial);
            if (viewport.width === 1280) await page.screenshot({ path: out + "/tv-720p.png" });

            await page.goto(base + "/tv/kod", { waitUntil: "domcontentloaded" });
            await page.waitForFunction(() => document.activeElement?.textContent === "A");
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(() => document.activeElement?.textContent === "B");
            await page.keyboard.press("Enter");
            const code = page.locator('input[name="code"]');
            await page.waitForFunction(() => document.querySelector('input[name="code"]')?.value === "B");
            await page.keyboard.type("CDE");
            await page.waitForFunction(() => document.querySelector('input[name="code"]')?.value === "BCDE");
            assert.equal(await page.getByRole("button", { name: "Połącz" }).isEnabled(), true);
            await page.keyboard.press("Backspace");
            await page.waitForFunction(() => document.querySelector('input[name="code"]')?.value === "BCD");
            assert.equal(await page.getByRole("button", { name: "Połącz" }).isEnabled(), false);
            await page.keyboard.type("O");
            assert.equal(await code.inputValue(), "BCD");
            await page.evaluate(() => {
              const event = new KeyboardEvent("keydown", { key: "Unidentified", bubbles: true, cancelable: true });
              Object.defineProperty(event, "keyCode", { value: 37 });
              document.activeElement.dispatchEvent(event);
            });
            await page.waitForFunction(() => document.activeElement?.textContent === "A");
            // Do not press "Połącz" or open game tiles: no room creation.
            if (viewport.width === 1280) await page.screenshot({ path: out + "/tv-kod-720p.png" });
          } finally { await context.close(); }
        });
      }
    }
  } finally { await browser.close(); }
}

assert.deepEqual(failures, [], "Failed UI scenarios: " + failures.join(", "));
console.log("LOCAL PWA/TV UI: PASS (simulated browsers, no physical device installation)");
