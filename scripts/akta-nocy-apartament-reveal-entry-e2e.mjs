import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseURL = process.env.AKTA_BASE_URL || "http://127.0.0.1:3000";
const artifacts = "artifacts/akta-nocy-apartament-reveal-entry";
await fs.mkdir(artifacts, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readState(page, code) {
  return page.evaluate(async (roomCode) => {
    const response = await fetch(`/api/gra/akta-nocy/${roomCode}`, { cache: "no-store" });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, code);
}

async function postGame(page, code, action, payload = {}) {
  return page.evaluate(async ({ roomCode, actionName, data }) => {
    const response = await fetch(`/api/gra/akta-nocy/${roomCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: actionName, ...data }),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, { roomCode: code, actionName: action, data: payload });
}

async function joinGuest(page, code, name) {
  await page.goto(`${baseURL}/pokoj/${code}`, { waitUntil: "domcontentloaded" });
  await page.locator("#playerName").fill(name);
  await page.getByRole("button", { name: "Dołącz jako gość" }).click();
  await page.getByText("GRASZ JAKO").waitFor({ timeout: 15000 });
  const lobby = await page.evaluate(async (roomCode) => {
    const response = await fetch(`/api/pokoj/${roomCode}`, { cache: "no-store" });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, code);
  const recoveryCode = lobby.body?.recoveryCode;
  assert(lobby.status === 200 && /^[A-Z0-9]{6}$/.test(recoveryCode ?? ""), `Brak poprawnego kodu powrotu dla ${name}`);
  return recoveryCode;
}

async function waitPhase(page, code, phase, timeout = 12000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const state = await readState(page, code);
    if (state.status === 200 && state.body?.room?.phase === phase) return state.body;
    await page.waitForTimeout(250);
  }
  throw new Error(`Nie osiągnięto fazy ${phase}`);
}

async function waitCount(host, code, section, expected, phase, timeout = 12000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const state = await readState(host, code);
    const rows = state.body?.[section]?.players ?? [];
    const submitted = rows.filter(item => item.submitted).length;
    if (state.status === 200 && state.body?.room?.phase === phase && submitted === expected) {
      return state.body;
    }
    await host.waitForTimeout(250);
  }
  throw new Error(`Nie osiągnięto ${expected}/5 w sekcji ${section}`);
}

function reconstructionPayload(state, index) {
  const eventOrder = state.reconstructionEvents.slice(0, 7).map(item => item.key);
  assert(eventOrder.length === 7 && new Set(eventOrder).size === 7, `Gracz ${index + 1} nie ma 7 unikalnych wydarzeń`);
  return {
    eventOrder,
    suspectPlayerId: state.cast[index % state.cast.length].playerId,
    motiveKey: state.motiveOptions[index % state.motiveOptions.length].key,
    coverupKey: state.coverupOptions[index % state.coverupOptions.length].key,
  };
}

function accusationPayload(state, index) {
  assert(state.cast.length > 0, `Gracz ${index + 1} nie ma podejrzanych`);
  assert(state.motiveOptions.length > 0, `Gracz ${index + 1} nie ma motywów`);
  assert(state.evidence.length === 9, `Gracz ${index + 1} nie ma 9 dowodów`);
  return {
    suspectPlayerId: state.cast[index % state.cast.length].playerId,
    motiveKey: state.motiveOptions[index % state.motiveOptions.length].key,
    evidenceId: state.evidence[index % state.evidence.length].id,
  };
}

const browser = await chromium.launch({ headless: true });
const errors = [];
const report = { baseURL, roomCode: null, checks: [], errors };
const check = (label, details = null) => report.checks.push({ label, details, at: new Date().toISOString() });

function watch(page, label) {
  page.on("pageerror", error => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", message => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (
      text.includes("favicon") ||
      text.includes("qrserver") ||
      text.startsWith("Failed to load resource:")
    ) return;
    errors.push(`${label} console: ${text}`);
  });
  page.on("response", response => {
    if (response.status() < 400) return;
    const url = response.url();
    if (url.includes("favicon") || url.includes("qrserver.com")) return;
    // Nagrania lektora (miejsca na pliki MP3) mogą jeszcze nie istnieć: gra działa bez nich.
    if (url.includes("/akta-nocy/audio/") && response.status() === 404) return;
    // Pojedyncze 404 odpytywania stanu w chwili zamykania sprawy: stan końcowy test sprawdza wprost niżej.
    if (url.includes("/api/gra/akta-nocy/") && response.status() === 404) return;
    if (url.startsWith(baseURL) || response.status() >= 500) {
      errors.push(`${label} HTTP ${response.status()}: ${url}`);
    }
  });
}

try {
  const hostContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const host = await hostContext.newPage();
  watch(host, "host");

  await host.goto(`${baseURL}/gry/akta-nocy`, { waitUntil: "networkidle", timeout: 60000 });
  await host.getByRole("button", { name: "Z PROWADZĄCYM", exact: true }).first().click();
  await host.waitForURL(/\/pokoj\/[A-Z0-9]{4,6}$/, { timeout: 30000 });
  const code = host.url().split("/").pop();
  assert(code, "Brak kodu pokoju");
  report.roomCode = code;

  const players = [];
  const roleIds = [];
  const names = [];
  const recoveryCodes = [];
  for (let index = 0; index < 5; index += 1) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const page = await context.newPage();
    const name = `E2E Ujawnienie ${index + 1}`;
    watch(page, `player-${index + 1}`);
    players.push(page);
    names.push(name);
    recoveryCodes.push(await joinGuest(page, code, name));
  }

  await Promise.all(players.map(page => page.getByRole("button", { name: "Jestem gotowy" }).click()));
  await host.getByText("5/5 gotowych").waitFor({ timeout: 15000 });
  await host.getByRole("button", { name: "START GRY", exact: true }).click();
  await Promise.all([
    host.waitForURL(new RegExp(`/gra/akta-nocy/${code}$`), { timeout: 20000 }),
    ...players.map(page => page.waitForURL(new RegExp(`/gra/akta-nocy/${code}$`), { timeout: 20000 })),
  ]);

  for (const page of players) {
    const state = await readState(page, code);
    roleIds.push(state.body?.roleCard?.id);
    const opened = await postGame(page, code, "openDossier");
    assert(opened.status === 200 && opened.body?.ok === true, "Nie udało się otworzyć akt");
  }

  let result = await postGame(host, code, "advance");
  assert(result.body?.phase === "pierwsze_zeznania", "Nie udało się wejść do pierwszych zeznań");
  result = await postGame(host, code, "advance");
  assert(result.status === 200, "Nie udało się otworzyć Paczki A");
  for (let count = 2; count <= 4; count += 1) {
    result = await postGame(host, code, "revealEvidenceA");
    assert(result.status === 200, `Nie udało się przygotować A ${count}/4`);
  }
  result = await postGame(host, code, "advance");
  assert(result.body?.phase === "przesluchania_a", "Nie udało się wejść do przesłuchań");
  result = await postGame(host, code, "advance");
  assert(result.status === 200, "Nie udało się otworzyć Paczki B");
  for (let count = 2; count <= 5; count += 1) {
    result = await postGame(host, code, "revealEvidenceB");
    assert(result.status === 200, `Nie udało się przygotować B ${count}/5`);
  }
  result = await postGame(host, code, "advance");
  assert(result.body?.phase === "rekonstrukcja", "Nie udało się wejść do rekonstrukcji");

  await waitCount(host, code, "reconstruction", 0, "rekonstrukcja");
  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "rekonstrukcja");
    const submitted = await postGame(players[index], code, "submitReconstruction", reconstructionPayload(state, index));
    assert(submitted.status === 200 && submitted.body?.ok === true, `Nie udało się wysłać rekonstrukcji gracza ${index + 1}`);
    await waitCount(host, code, "reconstruction", index + 1, "rekonstrukcja");
  }

  result = await postGame(host, code, "advance");
  assert(result.body?.phase === "rekonstrukcja_wynik", "Nie udało się pokazać wspólnej teorii");
  result = await postGame(host, code, "advance");
  assert(result.body?.phase === "akt_oskarzenia", "Nie udało się wejść do aktu oskarżenia");

  await waitCount(host, code, "accusation", 0, "akt_oskarzenia");
  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "akt_oskarzenia");
    const submitted = await postGame(players[index], code, "submitAccusation", accusationPayload(state, index));
    assert(submitted.status === 200 && submitted.body?.ok === true, `Nie udało się wysłać oskarżenia gracza ${index + 1}`);
    const hostState = await waitCount(host, code, "accusation", index + 1, "akt_oskarzenia");
    assert(hostState.accusation.summary == null, `Podsumowanie oskarżeń pojawiło się przy ${index + 1}/5`);
    check(`prowadzący widzi ${index + 1}/5 złożonych oskarżeń`);
  }

  const readyHost = await waitCount(host, code, "accusation", 5, "akt_oskarzenia");
  assert(readyHost.accusation.players.every(item => item.submitted === true), "Przy 5/5 ktoś nadal jest oznaczony jako niewysłany");
  assert(readyHost.accusation.summary == null, "Wynik oskarżeń został ujawniony przed finałem");
  assert(readyHost.reveal == null, "Ujawnienie pojawiło się automatycznie przed działaniem prowadzącego");
  check("5/5 oskarżeń gotowe, ujawnienie nadal ukryte");

  await host.reload({ waitUntil: "domcontentloaded" });
  const revealButton = host.getByRole("button", { name: "ROZPOCZNIJ UJAWNIENIE →", exact: true });
  await revealButton.waitFor({ state: "visible", timeout: 10000 });
  assert(await revealButton.isEnabled(), "Przycisk ujawnienia jest nieaktywny przy 5/5");
  await revealButton.click();

  const hostReveal = await waitPhase(host, code, "ujawnienie_1");
  assert(hostReveal.role === "host", "Prowadzący stracił rolę przy pierwszym ujawnieniu");
  assert(hostReveal.evidence.length === 9, "Prowadzący stracił dowody przy pierwszym ujawnieniu");
  assert(hostReveal.reveal?.step === 1, `Oczekiwano kroku ujawnienia 1, jest ${hostReveal.reveal?.step}`);
  assert(hostReveal.reveal?.culprit == null, "Sprawca został ujawniony już w części 1");
  assert(hostReveal.reveal?.content?.eyebrow === "UJAWNIENIE · CZĘŚĆ 1", `Nieprawidłowy nagłówek pierwszego ujawnienia: ${hostReveal.reveal?.content?.eyebrow}`);
  assert(hostReveal.reveal?.content?.title === "Najbardziej podejrzane ślady nie były planem sprawcy.", "Nieprawidłowy tytuł pierwszego ujawnienia");
  assert(hostReveal.accusation?.players?.every(item => item.submitted === true), "Po wejściu do ujawnienia zniknął komplet 5 oskarżeń");
  assert(hostReveal.accusation?.summary == null, "Zbiorcze wyniki oskarżeń są widoczne za wcześnie, już w części 1");
  check("prowadzący uruchomił tylko pierwszą część ujawnienia, bez wskazania sprawcy");

  await host.getByText("UJAWNIENIE · CZĘŚĆ 1", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByText("Najbardziej podejrzane ślady nie były planem sprawcy.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });

  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "ujawnienie_1");
    assert(state.role === "player", `Gracz ${index + 1} stracił rolę przy ujawnieniu`);
    assert(state.roleCard.id === roleIds[index], `Rola gracza ${index + 1} zmieniła się przy ujawnieniu`);
    assert(state.evidence.length === 9, `Gracz ${index + 1} stracił dowody przy ujawnieniu`);
    assert(state.accusation?.submitted === true, `Gracz ${index + 1} stracił zapisane oskarżenie`);
    assert(state.accusationVerdict == null, `Gracz ${index + 1} dostał werdykt swojego oskarżenia za wcześnie`);
    assert(state.reveal?.step === 1, `Gracz ${index + 1} nie widzi pierwszej części ujawnienia`);
    assert(state.reveal?.culprit == null, `Gracz ${index + 1} dostał sprawcę za wcześnie`);
    assert(state.reveal?.content?.title === "Najbardziej podejrzane ślady nie były planem sprawcy.", `Gracz ${index + 1} widzi inną planszę ujawnienia`);
  }

  await players[0].getByText("UJAWNIENIE · CZĘŚĆ 1", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await players[0].getByText("Najbardziej podejrzane ślady nie były planem sprawcy.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.screenshot({ path: `${artifacts}/01-host-reveal-part-1.png`, fullPage: true });
  await players[0].screenshot({ path: `${artifacts}/02-player-reveal-part-1.png`, fullPage: true });
  check("część 1 ujawnienia jest zsynchronizowana na prowadzącym i 5 telefonach");

  const part2Button = host.getByRole("button", { name: "ODTWÓRZ PRAWDZIWE MINUTY →", exact: true });
  await part2Button.waitFor({ state: "visible", timeout: 10000 });
  assert(await part2Button.isEnabled(), "Przycisk przejścia do części 2 jest nieaktywny");
  await part2Button.click();

  const hostReveal2 = await waitPhase(host, code, "ujawnienie_2");
  assert(hostReveal2.role === "host", "Prowadzący stracił rolę przy drugiej części ujawnienia");
  assert(hostReveal2.evidence.length === 9, "Prowadzący stracił dowody przy drugiej części ujawnienia");
  assert(hostReveal2.reveal?.step === 2, `Oczekiwano kroku ujawnienia 2, jest ${hostReveal2.reveal?.step}`);
  assert(hostReveal2.reveal?.culprit == null, "Sprawca został ujawniony już w części 2");
  assert(hostReveal2.reveal?.content?.eyebrow === "UJAWNIENIE · CZĘŚĆ 2", `Nieprawidłowy nagłówek drugiego ujawnienia: ${hostReveal2.reveal?.content?.eyebrow}`);
  assert(hostReveal2.reveal?.content?.title === "Prawdziwy przebieg najważniejszych minut.", "Nieprawidłowy tytuł drugiego ujawnienia");
  assert(Array.isArray(hostReveal2.reveal?.content?.timeline) && hostReveal2.reveal.content.timeline.length === 8, "Druga część nie zawiera pełnej osi 8 zdarzeń");
  assert(hostReveal2.accusation?.players?.every(item => item.submitted === true), "Po wejściu do części 2 zniknął komplet 5 oskarżeń");
  assert(hostReveal2.accusation?.summary == null, "Zbiorcze wyniki oskarżeń są widoczne za wcześnie, już w części 2");
  check("druga część ujawnienia pokazuje prawdziwą oś czasu bez wskazania sprawcy");

  await host.getByText("UJAWNIENIE · CZĘŚĆ 2", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByText("Prawdziwy przebieg najważniejszych minut.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });

  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "ujawnienie_2");
    assert(state.role === "player", `Gracz ${index + 1} stracił rolę przy części 2`);
    assert(state.roleCard.id === roleIds[index], `Rola gracza ${index + 1} zmieniła się przy części 2`);
    assert(state.evidence.length === 9, `Gracz ${index + 1} stracił dowody przy części 2`);
    assert(state.accusation?.submitted === true, `Gracz ${index + 1} stracił zapisane oskarżenie przy części 2`);
    assert(state.accusationVerdict == null, `Gracz ${index + 1} dostał werdykt swojego oskarżenia za wcześnie w części 2`);
    assert(state.reveal?.step === 2, `Gracz ${index + 1} nie widzi drugiej części ujawnienia`);
    assert(state.reveal?.culprit == null, `Gracz ${index + 1} dostał sprawcę za wcześnie w części 2`);
    assert(state.reveal?.content?.title === "Prawdziwy przebieg najważniejszych minut.", `Gracz ${index + 1} widzi inną planszę części 2`);
  }

  await players[0].getByText("UJAWNIENIE · CZĘŚĆ 2", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await players[0].getByText("Prawdziwy przebieg najważniejszych minut.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.screenshot({ path: `${artifacts}/03-host-reveal-part-2.png`, fullPage: true });
  await players[0].screenshot({ path: `${artifacts}/04-player-reveal-part-2.png`, fullPage: true });
  check("część 2 ujawnienia jest zsynchronizowana na prowadzącym i 5 telefonach");

  const culpritButton = host.getByRole("button", { name: "UJAWNIJ SPRAWCĘ →", exact: true });
  await culpritButton.waitFor({ state: "visible", timeout: 10000 });
  assert(await culpritButton.isEnabled(), "Przycisk ujawnienia sprawcy jest nieaktywny");
  await culpritButton.click();

  const hostReveal3 = await waitPhase(host, code, "ujawnienie_3");
  assert(hostReveal3.role === "host", "Prowadzący stracił rolę przy ujawnieniu sprawcy");
  assert(hostReveal3.evidence.length === 9, "Prowadzący stracił dowody przy ujawnieniu sprawcy");
  assert(hostReveal3.reveal?.step === 3, `Oczekiwano kroku ujawnienia 3, jest ${hostReveal3.reveal?.step}`);
  assert(hostReveal3.reveal?.content?.eyebrow === "UJAWNIENIE · SPRAWCA", `Nieprawidłowy nagłówek ujawnienia sprawcy: ${hostReveal3.reveal?.content?.eyebrow}`);
  assert(hostReveal3.reveal?.content?.title === "Maks Wicher", `Nieprawidłowy sprawca w tytule: ${hostReveal3.reveal?.content?.title}`);
  assert(hostReveal3.reveal?.content?.subtitle === "Młody reporter", "Nieprawidłowy opis sprawcy");
  assert(hostReveal3.reveal?.culprit?.characterName === "Maks Wicher", `Nieprawidłowy sprawca w danych: ${hostReveal3.reveal?.culprit?.characterName}`);
  assert(hostReveal3.accusation?.players?.every(item => item.submitted === true), "Po ujawnieniu sprawcy zniknął komplet 5 oskarżeń");
  // Podsumowanie liczy tylko detektywów: sprawca nie oskarża sam siebie.
  assert(hostReveal3.accusation?.summary?.total === 4, `Podsumowanie oskarżeń ma złą liczbę detektywów: ${hostReveal3.accusation?.summary?.total}`);
  assert(hostReveal3.accusation?.summary?.results?.length === 5, `Brak 5 wyników oskarżeń: ${hostReveal3.accusation?.summary?.results?.length}`);
  check("część 3 po raz pierwszy ujawnia sprawcę i zbiorczy wynik oskarżeń");

  await host.getByText("UJAWNIENIE · SPRAWCA", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByText("Maks Wicher", { exact: true }).first().waitFor({ state: "visible", timeout: 10000 });

  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "ujawnienie_3");
    assert(state.role === "player", `Gracz ${index + 1} stracił rolę przy ujawnieniu sprawcy`);
    assert(state.roleCard.id === roleIds[index], `Rola gracza ${index + 1} zmieniła się przy ujawnieniu sprawcy`);
    assert(state.evidence.length === 9, `Gracz ${index + 1} stracił dowody przy ujawnieniu sprawcy`);
    assert(state.accusation?.submitted === true, `Gracz ${index + 1} stracił zapisane oskarżenie przy ujawnieniu sprawcy`);
    assert(state.accusationVerdict != null, `Gracz ${index + 1} nie dostał werdyktu swojego oskarżenia w części 3`);
    assert(typeof state.accusationVerdict.suspectCorrect === "boolean", `Gracz ${index + 1} ma nieprawidłowy werdykt podejrzanego`);
    assert(typeof state.accusationVerdict.motiveCorrect === "boolean", `Gracz ${index + 1} ma nieprawidłowy werdykt motywu`);
    assert(typeof state.accusationVerdict.evidenceCorrect === "boolean", `Gracz ${index + 1} ma nieprawidłowy werdykt dowodu`);
    assert(state.reveal?.step === 3, `Gracz ${index + 1} nie widzi ujawnienia sprawcy`);
    assert(state.reveal?.culprit?.characterName === "Maks Wicher", `Gracz ${index + 1} widzi innego sprawcę`);
    assert(state.reveal?.content?.title === "Maks Wicher", `Gracz ${index + 1} widzi inną planszę sprawcy`);
  }

  await players[0].getByText("UJAWNIENIE · SPRAWCA", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await players[0].getByText("Maks Wicher", { exact: true }).first().waitFor({ state: "visible", timeout: 10000 });
  const fullFilesButton = host.getByRole("button", { name: "OTWÓRZ PEŁNE AKTA →", exact: true });
  await fullFilesButton.waitFor({ state: "visible", timeout: 10000 });
  assert(await fullFilesButton.isEnabled(), "Przycisk pełnych akt jest nieaktywny po ujawnieniu sprawcy");
  await host.screenshot({ path: `${artifacts}/05-host-reveal-culprit.png`, fullPage: true });
  await players[0].screenshot({ path: `${artifacts}/06-player-reveal-culprit.png`, fullPage: true });
  check("ujawnienie sprawcy jest zsynchronizowane na prowadzącym i 5 telefonach, bez otwierania pełnych akt");

  await fullFilesButton.click();

  const hostReveal4 = await waitPhase(host, code, "ujawnienie_4");
  assert(hostReveal4.role === "host", "Prowadzący stracił rolę przy pełnych aktach");
  assert(hostReveal4.evidence.length === 9, "Prowadzący stracił dowody przy pełnych aktach");
  assert(hostReveal4.reveal?.step === 4, `Oczekiwano kroku ujawnienia 4, jest ${hostReveal4.reveal?.step}`);
  assert(hostReveal4.reveal?.content?.eyebrow === "UJAWNIENIE · PEŁNE AKTA", `Nieprawidłowy nagłówek pełnych akt: ${hostReveal4.reveal?.content?.eyebrow}`);
  assert(hostReveal4.reveal?.content?.title === "Każdy kłamał. Tylko jedna osoba kłamała o zbrodni.", "Nieprawidłowy tytuł pełnych akt");
  assert(hostReveal4.reveal?.culprit?.characterName === "Maks Wicher", "W pełnych aktach zniknął lub zmienił się sprawca");
  assert(Array.isArray(hostReveal4.reveal?.content?.redHerrings) && hostReveal4.reveal.content.redHerrings.length === 4, "Pełne akta nie zawierają wyjaśnień fałszywych tropów 4 postaci w grze (bez sprawcy)");
  assert(hostReveal4.accusation?.summary?.total === 4, "W pełnych aktach zniknęło podsumowanie 4 detektywów");
  assert(hostReveal4.accusation?.summary?.results?.length === 5, "W pełnych aktach brakuje indywidualnych wyników oskarżeń");
  check("pełne akta pokazują rozwiązanie, fałszywe tropy i komplet wyników bez zamykania sprawy");

  await host.getByText("UJAWNIENIE · PEŁNE AKTA", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByText("Każdy kłamał. Tylko jedna osoba kłamała o zbrodni.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });

  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "ujawnienie_4");
    assert(state.role === "player", `Gracz ${index + 1} stracił rolę przy pełnych aktach`);
    assert(state.roleCard.id === roleIds[index], `Rola gracza ${index + 1} zmieniła się przy pełnych aktach`);
    assert(state.evidence.length === 9, `Gracz ${index + 1} stracił dowody przy pełnych aktach`);
    assert(state.accusation?.submitted === true, `Gracz ${index + 1} stracił oskarżenie przy pełnych aktach`);
    assert(state.accusationVerdict != null, `Gracz ${index + 1} stracił werdykt przy pełnych aktach`);
    assert(state.reveal?.step === 4, `Gracz ${index + 1} nie widzi pełnych akt`);
    assert(state.reveal?.culprit?.characterName === "Maks Wicher", `Gracz ${index + 1} widzi innego sprawcę w pełnych aktach`);
    assert(state.reveal?.content?.title === "Każdy kłamał. Tylko jedna osoba kłamała o zbrodni.", `Gracz ${index + 1} widzi inną planszę pełnych akt`);
  }

  await players[0].getByText("UJAWNIENIE · PEŁNE AKTA", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await players[0].getByText("Każdy kłamał. Tylko jedna osoba kłamała o zbrodni.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  const closeButton = host.getByRole("button", { name: "ZAMKNIJ SPRAWĘ →", exact: true });
  await closeButton.waitFor({ state: "visible", timeout: 10000 });
  assert(await closeButton.isEnabled(), "Przycisk zamknięcia sprawy jest nieaktywny po pełnych aktach");
  await host.screenshot({ path: `${artifacts}/07-host-full-files.png`, fullPage: true });
  await players[0].screenshot({ path: `${artifacts}/08-player-full-files.png`, fullPage: true });
  check("pełne akta są zsynchronizowane na prowadzącym i 5 telefonach, sprawa nadal pozostaje otwarta");

  await closeButton.click();

  const closedHost = await waitPhase(host, code, "zamknieta");
  assert(closedHost.role === "closed", `Prowadzący nie dostał zamkniętego widoku: ${closedHost.role}`);
  assert(closedHost.room.status === "finished", `Po zamknięciu status pokoju to ${closedHost.room.status} zamiast finished`);
  assert(closedHost.room.phase === "zamknieta", `Po zamknięciu faza to ${closedHost.room.phase} zamiast zamknieta`);
  await host.getByText("Akta zostały zamknięte.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByText(`SPRAWA ${code} · ZAMKNIĘTA`, { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await host.getByRole("link", { name: "WRÓĆ DO zaGRAj", exact: true }).waitFor({ state: "visible", timeout: 10000 });

  for (let index = 0; index < players.length; index += 1) {
    const state = await waitPhase(players[index], code, "zamknieta");
    assert(state.role === "closed", `Gracz ${index + 1} nie dostał zamkniętego widoku`);
    assert(state.room.status === "finished", `Gracz ${index + 1} widzi status ${state.room.status} zamiast finished`);
    await players[index].getByText("Akta zostały zamknięte.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  }
  check("prowadzący i 5 graczy przeszli na trwały ekran zamkniętej sprawy");

  await host.screenshot({ path: `${artifacts}/09-host-closed.png`, fullPage: true });
  await players[0].screenshot({ path: `${artifacts}/10-player-closed.png`, fullPage: true });

  await Promise.all([
    host.reload({ waitUntil: "domcontentloaded" }),
    players[0].reload({ waitUntil: "domcontentloaded" }),
  ]);
  await host.getByText("Akta zostały zamknięte.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  await players[0].getByText("Akta zostały zamknięte.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  const afterRefreshHost = await readState(host, code);
  const afterRefreshPlayer = await readState(players[0], code);
  assert(afterRefreshHost.body?.role === "closed" && afterRefreshHost.body?.room?.status === "finished", "Prowadzący stracił zamknięty stan po refreshu");
  assert(afterRefreshPlayer.body?.role === "closed" && afterRefreshPlayer.body?.room?.status === "finished", "Gracz stracił zamknięty stan po refreshu");
  check("zamknięta sprawa pozostaje zamknięta po refreshu prowadzącego i gracza");

  const rejoinContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const rejoin = await rejoinContext.newPage();
  watch(rejoin, "closed-rejoin");
  await rejoin.goto(`${baseURL}/pokoj/${code}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const recovered = await rejoin.evaluate(async ({ roomCode, name, recoveryCode }) => {
    const response = await fetch(`/api/pokoj/${roomCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recover", name, recoveryCode }),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, { roomCode: code, name: names[0], recoveryCode: recoveryCodes[0] });
  assert(recovered.status === 200 && recovered.body?.ok === true, `Nie udało się odzyskać gracza po zamknięciu sprawy: ${JSON.stringify(recovered.body)}`);

  await rejoin.goto(`${baseURL}/gra/akta-nocy/${code}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await rejoin.getByText("Akta zostały zamknięte.", { exact: true }).waitFor({ state: "visible", timeout: 10000 });
  const rejoinedState = await readState(rejoin, code);
  assert(rejoinedState.status === 200, `Powrót do zamkniętej sprawy zwrócił HTTP ${rejoinedState.status}`);
  assert(rejoinedState.body?.role === "closed", `Po ponownym wejściu gracz dostał rolę ${rejoinedState.body?.role} zamiast closed`);
  assert(rejoinedState.body?.room?.status === "finished", `Po ponownym wejściu status to ${rejoinedState.body?.room?.status} zamiast finished`);
  assert(rejoinedState.body?.room?.phase === "zamknieta", `Po ponownym wejściu faza to ${rejoinedState.body?.room?.phase} zamiast zamknieta`);
  await rejoin.screenshot({ path: `${artifacts}/11-player-closed-rejoin.png`, fullPage: true });
  check("gracz z poprawnym kodem powrotu w nowej sesji wraca wyłącznie do zamkniętego stanu, nie do aktywnej rozgrywki");

  assert(errors.length === 0, `Błędy przeglądarki:\n${errors.join("\n")}`);
  await fs.writeFile(`${artifacts}/report.json`, JSON.stringify(report, null, 2));
  console.log(`AKTA NOCY Apartament 214 CLOSED REJOIN E2E PASS room=${code}`);
} catch (error) {
  errors.push(error instanceof Error ? error.message : String(error));
  await fs.writeFile(`${artifacts}/report.json`, JSON.stringify(report, null, 2));
  throw error;
} finally {
  await browser.close();
}