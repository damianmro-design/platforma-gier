// „Co Wy na to?” bez prowadzącego: twórca pokoju gra, Graś (telefon twórcy) przechodzi dalej sam.
import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseURL = process.env.CLP_BASE_URL || "http://127.0.0.1:3000";
const artifacts = "artifacts/co-wy-na-to-auto";
await fs.mkdir(artifacts, { recursive: true });

const warmup = [
  ["dziesiec_tysiecy", "Wakacje"],
  ["poranek", "Telefon"],
  ["wieczor", "Domówka"],
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function call(page, path, init) {
  return page.evaluate(async ({ path: url, init: options }) => {
    const response = await fetch(url, { cache: "no-store", ...options });
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    return { status: response.status, body };
  }, { path, init });
}

const readState = (page, code) => call(page, `/api/gra/co-ludzie-powiedza/${code}`);
const post = (page, code, payload) => call(page, `/api/gra/co-ludzie-powiedza/${code}`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

async function waitFor(page, code, predicate, label, timeout = 40000) {
  const deadline = Date.now() + timeout;
  let last = null;
  while (Date.now() < deadline) {
    last = await readState(page, code);
    if (last.status === 200 && predicate(last.body)) return last.body;
    await page.waitForTimeout(500);
  }
  throw new Error(`Timeout: ${label}. Last: ${JSON.stringify(last)?.slice(0, 500)}`);
}

async function joinGuest(page, code, name) {
  await page.goto(`${baseURL}/pokoj/${code}`, { waitUntil: "domcontentloaded" });
  await page.locator("#playerName").fill(name);
  await page.getByRole("button", { name: "Dołącz jako gość" }).click();
  await page.getByText("GRASZ JAKO").waitFor({ timeout: 15000 });
}

const browser = await chromium.launch(
  process.env.CHROME_BIN ? { headless: true, executablePath: process.env.CHROME_BIN } : { headless: true },
);
const errors = [];
const report = { baseURL, roomCode: null, checks: [], errors };
const check = (label) => report.checks.push(label);

function watch(page, label) {
  page.on("pageerror", (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("favicon") || text.includes("qrserver") || text.startsWith("Failed to load resource:")) return;
    errors.push(`${label} console: ${text}`);
  });
}

try {
  const pages = [];
  for (let index = 0; index < 4; index += 1) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const page = await context.newPage();
    watch(page, index === 0 ? "creator" : `player-${index}`);
    pages.push(page);
  }
  const [creator] = pages;

  await creator.goto(`${baseURL}/gry/co-wy-na-to`, { waitUntil: "networkidle" });
  await creator.locator('input[name="clpMode"][value="szybki"]').check({ force: true });
  await creator.locator('input[name="clpPlay"][value="auto"]').check({ force: true });
  await creator.getByText("🤖 bez prowadzącego, prowadzi Graś", { exact: true }).waitFor({ timeout: 5000 });
  await creator.getByRole("button", { name: "Utwórz pokój", exact: true }).click();
  await creator.waitForURL(/\/pokoj\/[A-Z0-9]{4,6}$/);
  const code = creator.url().split("/").pop();
  report.roomCode = code;
  await creator.getByText(/Graś prowadzi rundy/).waitFor({ timeout: 15000 });
  check("auto room created");

  for (let index = 0; index < pages.length; index += 1) {
    await joinGuest(pages[index], code, index === 0 ? "E2E Twórca" : `E2E Gracz ${index}`);
  }
  await Promise.all(pages.map((page) => page.getByRole("button", { name: "Jestem gotowy" }).click()));
  await creator.getByRole("button", { name: /Podziel na drużyny|Losuj ponownie/ }).click();
  const start = creator.getByRole("button", { name: "START GRY", exact: true });
  await start.waitFor({ state: "visible", timeout: 15000 });
  await start.click();
  await Promise.all(pages.map((page) => page.waitForURL(new RegExp(`/gra/co-ludzie-powiedza/${code}$`), { timeout: 20000 })));
  check("creator is a player and started the game");

  const states = await Promise.all(pages.map((page) => readState(page, code)));
  states.forEach((state, index) => assert(state.status === 200 && state.body?.role === "player", `Osoba ${index} nie ma widoku gracza`));
  const metas = await Promise.all(pages.map((page) => call(page, `/api/gra/co-ludzie-powiedza/${code}/gras`)));
  metas.forEach((meta, index) => {
    assert(meta.body?.playMode === "auto", "Brak trybu bez prowadzącego");
    assert(Boolean(meta.body?.controls) === (index === 0), `Sterowanie ma niewłaściwa osoba (${index})`);
  });
  await creator.getByText("GRAŚ PROWADZI").first().waitFor({ timeout: 15000 });
  await pages[1].getByText("GRAŚ PROWADZI").first().waitFor({ timeout: 15000 });
  check("everyone sees Graś; only the creator controls the pace");

  for (const page of pages) {
    for (const [questionKey, answer] of warmup) {
      const result = await post(page, code, { action: "answer", questionKey, answer });
      assert(result.status === 200, `Rozgrzewka odrzucona: ${JSON.stringify(result.body)}`);
    }
  }
  await waitFor(creator, code, (body) => body.room?.phase === "round_1", "Graś starts round 1 after the warm-up");
  await creator.screenshot({ path: `${artifacts}/01-creator-round1.png`, fullPage: true });
  check("Graś started round 1 by itself");

  const byId = new Map();
  for (let index = 0; index < pages.length; index += 1) byId.set(states[index].body.player.id, pages[index]);
  for (let guard = 0; guard < 6; guard += 1) {
    const current = (await readState(creator, code)).body;
    if (current.round1?.mode === "between") break;
    const answerer = byId.get(current.round1?.answerer?.id);
    assert(answerer, "Brak odpowiadającego w rundzie 1");
    await post(answerer, code, { action: "round1Guess", guess: `e2e_pudlo_${guard}_${Date.now()}` });
    await creator.waitForTimeout(300);
  }
  await waitFor(creator, code, (body) => body.round1?.questionIndex === 1, "Graś moves to the next question", 40000);
  await pages[2].screenshot({ path: `${artifacts}/02-player-next-question.png`, fullPage: true });
  check("after the reveal Graś moved to the next question by itself");

  if (errors.length) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
} catch (error) {
  report.errors.push(error instanceof Error ? error.stack || error.message : String(error));
  throw error;
} finally {
  await fs.writeFile(`${artifacts}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
