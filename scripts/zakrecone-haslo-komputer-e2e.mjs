import { chromium } from "playwright";

// Tryb „Graj na tym komputerze”: plansza i panel prowadzącego na jednym ekranie.
const baseURL = process.env.ZH_BASE_URL || "http://127.0.0.1:3000";
const launchOptions = process.env.CHROME_BIN ? { headless: true, executablePath: process.env.CHROME_BIN } : { headless: true };
const browser = await chromium.launch(launchOptions);
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, baseURL });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [label, url, w, h] of [["HOMEDESK", "/", 1440, 900], ["GAMEDESK", "/gry/zakrecone-haslo", 1440, 900], ["GAMEMOB", "/gry/pod-przykrywka", 390, 844]]) {
    const shotPage = await browser.newPage({ viewport: { width: w, height: h }, baseURL });
    await shotPage.goto(url);
    await shotPage.waitForTimeout(1500);
    await shotPage.mouse.wheel(0, 1600);
    await shotPage.waitForTimeout(800);
    const shot = await shotPage.screenshot({ type: "jpeg", quality: 50 });
    console.log(label + ":" + shot.toString("base64"));
    await shotPage.close();
  }
  await page.goto("/gry/zakrecone-haslo");
  await page.getByRole("button", { name: "💻 Graj na tym komputerze →" }).click();
  await page.waitForURL(/\/komputer\/[A-Z0-9]{4}$/, { timeout: 30000 });
  const code = page.url().split("/").pop();
  console.log("Pokój", code);

  await page.getByText("Wpiszcie imiona graczy w panelu po prawej").first().waitFor({ timeout: 20000 });
  const panel = page.getByRole("complementary", { name: "Sterowanie prowadzącego" });
  const inputs = panel.locator("input");
  await inputs.first().waitFor({ timeout: 20000 });
  for (const [index, name] of ["Ola", "Kuba", "Babcia"].entries()) await inputs.nth(index).fill(name);
  await panel.getByRole("button", { name: "Zaczynamy" }).click();

  // Plansza po lewej pokazuje zasady do przeczytania, panel po prawej przycisk kręcenia.
  await page.getByText("Po przeczytaniu zakręćcie kołem w panelu po prawej.").first().waitFor({ timeout: 30000 });
  const spin = panel.getByRole("button", { name: "Przeczytane, kręcimy kołem" });
  await spin.waitFor({ timeout: 20000 });

  // Plansza nie może chować się pod panelem: jej prawa krawędź kończy się przed panelem.
  const panelBox = await panel.boundingBox();
  const stageBox = await page.locator("main").first().boundingBox();
  if (!panelBox || !stageBox || stageBox.x + stageBox.width > panelBox.x + 1) {
    throw new Error(`Plansza nachodzi na panel: ${JSON.stringify({ stageBox, panelBox })}`);
  }

  await spin.click();
  await page.waitForTimeout(8000);
  // Po zakręceniu panel pokazuje litery do wyboru.
  await panel.getByText("Teraz gra", { exact: true }).waitFor({ timeout: 20000 });
  const state = await page.evaluate(async (roomCode) => (await fetch(`/api/pilot/${roomCode}`, { cache: "no-store" })).json(), code);
  const event = state?.game?.lastEvent?.type ?? state?.latest?.lastEvent?.type;
  console.log("Ostatnie zdarzenie:", event ?? JSON.stringify(state).slice(0, 300));
  if (!state?.game) throw new Error("Brak stanu gry po zakręceniu.");
  if (errors.length) throw new Error(`Błędy strony: ${errors.join(" | ")}`);
  console.log("OK: gra na jednym komputerze działa.");
} finally {
  await browser.close();
}
