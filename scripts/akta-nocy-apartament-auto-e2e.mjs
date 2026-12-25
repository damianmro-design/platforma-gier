// Akta Nocy · Apartament 214 bez prowadzącego: twórca pokoju gra, Graś prowadzi,
// a nikt (także twórca) nie dostaje widoku prowadzącego z rozwiązaniem.
import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseURL = process.env.AKTA_BASE_URL || "http://127.0.0.1:3000";
const artifacts = "artifacts/akta-nocy-apartament-auto";
await fs.mkdir(artifacts, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readState(page, code) {
  return page.evaluate(async (roomCode) => {
    const response = await fetch(`/api/gra/akta-nocy/${roomCode}`, { cache: "no-store" });
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    return { status: response.status, body };
  }, code);
}

async function post(page, code, action) {
  return page.evaluate(async ({ roomCode, action: name }) => {
    const response = await fetch(`/api/gra/akta-nocy/${roomCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: name }),
    });
    return response.status;
  }, { roomCode: code, action });
}

async function waitPhase(page, code, phase, timeout = 40000) {
  const deadline = Date.now() + timeout;
  let last = null;
  while (Date.now() < deadline) {
    last = await readState(page, code);
    if (last.status === 200 && last.body?.room?.phase === phase) return last.body;
    await page.waitForTimeout(500);
  }
  throw new Error(`Timeout waiting for ${phase}. Last: ${JSON.stringify(last)?.slice(0, 500)}`);
}

async function joinGuest(page, code, name) {
  await page.goto(`${baseURL}/pokoj/${code}`, { waitUntil: "domcontentloaded" });
  await page.locator("#playerName").fill(name);
  await page.getByRole("button", { name: "Dołącz jako gość" }).click();
  await page.getByText("GRASZ JAKO").waitFor({ timeout: 15000 });
}

const browser = await chromium.launch({ headless: true });
const errors = [];
const report = { baseURL, roomCode: null, checks: [], errors };
const check = (label) => report.checks.push(label);

function watch(page, label) {
  page.on("pageerror", (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // 400/403/409: zamierzone odmowy (etap jeszcze niegotowy, gracz bez sterowania).
    if (text.includes("favicon") || text.includes("qrserver") || /status of 40[013459]/.test(text)) return;
    errors.push(`${label} console: ${text}`);
  });
}

try {
  const pages = [];
  for (let index = 0; index < 5; index += 1) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const page = await context.newPage();
    watch(page, index === 0 ? "creator" : `player-${index}`);
    pages.push(page);
  }
  const [creator] = pages;

  await creator.goto(`${baseURL}/gry/akta-nocy`, { waitUntil: "networkidle", timeout: 60000 });
  await creator.getByRole("button", { name: "BEZ PROWADZĄCEGO", exact: true }).first().click();
  await creator.waitForURL(/\/pokoj\/[A-Z0-9]{4,6}$/, { timeout: 30000 });
  const code = creator.url().split("/").pop();
  report.roomCode = code;
  await creator.getByText(/śledztwo prowadzi Graś/).waitFor({ timeout: 15000 });
  check("auto Apartament 214 room created");

  for (let index = 0; index < pages.length; index += 1) {
    await joinGuest(pages[index], code, index === 0 ? "E2E Twórca" : `E2E Detektyw ${index}`);
  }
  await Promise.all(pages.map((page) => page.getByRole("button", { name: "Jestem gotowy" }).click()));
  await Promise.all(pages.map((page) => page.waitForURL(new RegExp(`/gra/akta-nocy/${code}$`), { timeout: 30000 })));
  check("lobby started automatically with the creator as a player");

  const states = await Promise.all(pages.map((page) => readState(page, code)));
  states.forEach((state, index) => {
    assert(state.status === 200 && state.body?.role === "player", `Osoba ${index} nie ma widoku gracza: ${state.body?.role}`);
    assert(state.body.playMode === "auto", "Brak trybu bez prowadzącego");
    assert(Boolean(state.body.controls) === (index === 0), `Sterowanie ma niewłaściwa osoba (${index})`);
    assert(!("progress" in state.body), "Gracz dostał postęp prowadzącego");
  });
  check("everyone has a private player view; only the creator has controls");

  const otherAdvance = await post(pages[1], code, "advance");
  assert(otherAdvance === 403, `Zwykły gracz mógł przełączyć etap: ${otherAdvance}`);

  for (const page of pages) {
    const open = page.getByRole("button", { name: "OTWÓRZ AKTA", exact: true });
    await open.waitFor({ state: "visible", timeout: 15000 });
    await open.click();
    await page.getByRole("button", { name: "UKRYJ AKTA", exact: true }).waitFor({ timeout: 10000 });
    await page.getByRole("button", { name: "UKRYJ AKTA", exact: true }).click();
  }
  await waitPhase(creator, code, "pierwsze_zeznania", 45000);
  check("Graś moved on after all dossiers were opened");

  await creator.getByText("GRAŚ PROWADZI ŚLEDZTWO").first().waitFor({ timeout: 15000 });
  await creator.getByText("STEROWANIE · TWÓRCA POKOJU").waitFor({ timeout: 10000 });
  await pages[2].getByText("GRAŚ PROWADZI ŚLEDZTWO").first().waitFor({ timeout: 15000 });
  assert(!(await pages[2].getByText("STEROWANIE · TWÓRCA POKOJU").count()), "Zwykły gracz widzi sterowanie");
  await creator.screenshot({ path: `${artifacts}/01-creator-statements.png`, fullPage: true });

  await creator.getByRole("button", { name: "Dalej →" }).click();
  await waitPhase(creator, code, "dowody_a_1", 20000);
  await pages[3].screenshot({ path: `${artifacts}/02-player-evidence.png`, fullPage: true });
  check("creator moved the case to the first evidence");

  if (errors.length) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
} catch (error) {
  report.errors.push(error instanceof Error ? error.stack || error.message : String(error));
  throw error;
} finally {
  await fs.writeFile(`${artifacts}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
