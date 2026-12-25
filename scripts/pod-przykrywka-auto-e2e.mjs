// Pod Przykrywką bez prowadzącego: twórca pokoju gra, Graś prowadzi, a stan prowadzącego
// (z hasłem Agentów) nie trafia do nikogo z graczy.
import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseURL = process.env.PP_BASE_URL || "http://127.0.0.1:3000";
const artifacts = "artifacts/pod-przykrywka-auto";
await fs.mkdir(artifacts, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readState(page, code) {
  return page.evaluate(async (roomCode) => {
    const response = await fetch(`/api/gra/pod-przykrywka/${roomCode}`, { cache: "no-store" });
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    return { status: response.status, body };
  }, code);
}

async function post(page, code, payload) {
  return page.evaluate(async ({ roomCode, body }) => {
    const response = await fetch(`/api/gra/pod-przykrywka/${roomCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let result = null;
    try { result = await response.json(); } catch { result = null; }
    return { status: response.status, body: result };
  }, { roomCode: code, body: payload });
}

async function waitForState(page, code, predicate, label, timeout = 25000) {
  const deadline = Date.now() + timeout;
  let last = null;
  while (Date.now() < deadline) {
    last = await readState(page, code);
    if (last.status === 200 && last.body?.game && predicate(last.body.game, last.body)) return last.body;
    await page.waitForTimeout(300);
  }
  throw new Error(`Timeout waiting for ${label}. Last: ${JSON.stringify(last)?.slice(0, 600)}`);
}

async function joinGuest(page, code, name) {
  await page.goto(`${baseURL}/pokoj/${code}`, { waitUntil: "domcontentloaded" });
  await page.locator("#playerName").fill(name);
  await page.getByRole("button", { name: "Dołącz jako gość" }).click();
  await page.getByText("GRASZ JAKO").waitFor({ timeout: 10000 });
}

const browser = await chromium.launch(
  process.env.CHROME_BIN ? { headless: true, executablePath: process.env.CHROME_BIN } : { headless: true },
);
const errors = [];
const report = { baseURL, roomCode: null, checks: [], errors };
const check = (label, details = null) => report.checks.push({ label, details });

function watch(page, label) {
  page.on("pageerror", (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("favicon") || text.includes("qrserver") || /status of 40[134]/.test(text)) return;
    errors.push(`${label} console: ${text}`);
  });
}

try {
  const contexts = await Promise.all(
    Array.from({ length: 6 }, () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })),
  );
  const pages = await Promise.all(contexts.map((context) => context.newPage()));
  pages.forEach((page, index) => watch(page, index === 0 ? "creator" : `player-${index}`));
  const [creator] = pages;

  await creator.goto(`${baseURL}/gry/pod-przykrywka`, { waitUntil: "networkidle" });
  await creator.getByRole("button", { name: "🤖 Gra bez prowadzącego", exact: true }).click();
  await creator.waitForURL(/\/pokoj\/[A-Z0-9]{4,6}$/);
  const code = creator.url().split("/").pop();
  report.roomCode = code;
  await creator.getByText(/Bez prowadzącego · Graś prowadzi/).waitFor({ timeout: 10000 });
  check("auto room created", code);

  for (let index = 0; index < pages.length; index += 1) {
    await joinGuest(pages[index], code, index === 0 ? "E2E Twórca" : `E2E Gracz ${index}`);
  }
  check("creator and five players joined as players");

  await Promise.all(pages.map((page) => page.getByRole("button", { name: "Jestem gotowy" }).click()));
  await creator.getByRole("button", { name: "START GRY", exact: true }).waitFor({ state: "visible", timeout: 15000 });
  await creator.getByRole("button", { name: "START GRY", exact: true }).click();
  await Promise.all(pages.map((page) => page.waitForURL(new RegExp(`/gra/pod-przykrywka/${code}$`), { timeout: 20000 })));

  const briefing = await Promise.all(pages.map((page) => waitForState(page, code, (game) => game.phase === "briefing", "briefing")));
  briefing.forEach((body, index) => {
    assert(body.role === "player", `Osoba ${index} nie dostała widoku gracza: ${body.role}`);
    assert(body.playMode === "auto", "Brak trybu bez prowadzącego w odpowiedzi");
    assert(body.game.currentPlayer?.role, `Osoba ${index} nie ma prywatnej roli`);
    assert(Boolean(body.controls) === (index === 0), `Sterowanie ma niewłaściwa osoba (${index})`);
  });
  const saboteurs = briefing.filter((body) => body.game.currentPlayer.role === "saboteur").length;
  assert(saboteurs === 1, `Oczekiwano 1 Oszusta, jest ${saboteurs}`);
  check("everyone, creator included, gets a private player view; only the creator has controls");

  await creator.getByText("GRAŚ PROWADZI").first().waitFor({ timeout: 10000 });
  await creator.getByText("STEROWANIE · TWÓRCA POKOJU").waitFor({ timeout: 10000 });
  await pages[1].getByText("GRAŚ PROWADZI").first().waitFor({ timeout: 10000 });
  assert(!(await pages[1].getByText("STEROWANIE · TWÓRCA POKOJU").count()), "Zwykły gracz widzi sterowanie");
  await creator.screenshot({ path: `${artifacts}/01-creator-briefing.png`, fullPage: true });
  check("Graś panel visible; controls only for the creator");

  const otherAdvance = await post(pages[1], code, { action: "advance" });
  assert(otherAdvance.status === 403, `Zwykły gracz mógł przełączyć fazę: ${otherAdvance.status}`);

  await creator.getByRole("button", { name: "Dalej →" }).click();
  const mission = await waitForState(creator, code, (game) => game.phase === "mission", "mission 1");
  check("creator moved from briefing to mission", mission.game.missionIndex);

  for (const page of pages) {
    const state = await readState(page, code);
    const mode = state.body.game.mission?.responseMode;
    const answer = mode === "choice" ? state.body.game.mission.options[0] : "Myślę, że to pasuje";
    const result = await post(page, code, { action: "answer", answer });
    assert(result.status === 200, `Odpowiedź odrzucona: ${JSON.stringify(result.body)}`);
  }
  await waitForState(creator, code, (game) => game.phase === "evidence", "auto advance to evidence", 30000);
  await pages[2].screenshot({ path: `${artifacts}/02-player-evidence.png`, fullPage: true });
  check("Graś moved on by itself after all answers");

  if (errors.length) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
} catch (error) {
  report.errors.push(error instanceof Error ? error.stack || error.message : String(error));
  throw error;
} finally {
  await fs.writeFile(`${artifacts}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
