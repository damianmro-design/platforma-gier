// Test UI only: synthetic sessions and intercepted APIs, never production data.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3000";
assert.equal(process.env.REFERRAL_ISOLATED_BROWSER, "1", "Run only in isolated browser CI");
const storageKey = "sb-ggxfccvrswbnxfuavnht-auth-token";
const code = "ABCDEFGHIJKLMNOPQRSTUVWXYZ123456";
const referralLink = "https://zagraj.fun/?ref=" + code;
const session = (id) => ({
  access_token: "synthetic-" + id,
  refresh_token: "synthetic-refresh-" + id,
  token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now()/1000) + 3600,
  user: { id, aud: "authenticated", role: "authenticated", email: id + "@example.invalid",
    app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
});
const owner = session("11111111-1111-4111-8111-111111111111");
const other = session("22222222-2222-4222-8222-222222222222");
const app = { capture: true, panel: true, hostGate: false, serverOnlyRooms: false };
const policy = { capture_enabled: true, rewards_enabled: true, hosting_gate_enabled: false,
  guest_plays: 3, starter_slots: 3, overflow_tokens: 100, open_slugs: ["floor-party"] };
const summary = { codes: 1, referrals: {total: 2,pending: 1,qualified: 0,rewarded: 1,rejected: 0},
  keys_issued: 1, keys_spent: 0, tokens_issued: 0, games_unlocked: 0, starters_chosen: 0,
  awaiting_email: 0, retrying: 0, manual_review: 0, policy, issues: [],
  monitoring: {referrals_24h:2,active_referrers_24h:1,max_per_referrer_24h:2,rewarded_24h:1,same_mailbox_rejected:0,confirmed_waiting_over_1h:1} };
const games = [{slug:"szyfr",title:"Szyfr",owned:false,href:"/gry/szyfr"},
  {slug:"tylko-my",title:"Tylko my",owned:true,href:"/gry/tylko-my"}];
let adminEnabled = true, playerEnabled = true, holdOwnerResponse = null, claimed = false;
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: {width:375,height:812}, serviceWorkers:"block" });
  await context.addInitScript(({key,session}) => {
    if (!localStorage.getItem("test-session-seeded")) {
      localStorage.setItem(key,JSON.stringify(session));
      localStorage.setItem("test-session-seeded","yes");
    }
    Object.defineProperty(navigator,"clipboard",{ configurable:true, value:{
      writeText: async (value) => { window.testClipboard = value; }
    }});
    Object.defineProperty(navigator,"share",{ configurable:true, value:async (value) => { window.testShare = value; } });
  }, {key:storageKey, session:owner});
  const fulfill = (route,status,json) => route.fulfill({status,json,headers:{"cache-control":"no-store"}});
  await context.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/admin/referrals") {
      const isOwner = req.headers().authorization === "Bearer " + owner.access_token;
      if (!isOwner) return fulfill(route,403,{error:"Tylko właściciel."});
      if (holdOwnerResponse) await holdOwnerResponse;
      if (!adminEnabled) return fulfill(route,404,{enabled:false});
      return fulfill(route,200,{enabled:true,summary,app});
    }
    if (url.pathname === "/api/account/referrals") {
      if (!playerEnabled) return fulfill(route,404,{enabled:false});
      assert.equal(req.headers().authorization,"Bearer " + owner.access_token);
      if(req.method() === "POST") {
        assert.deepEqual(req.postDataJSON(),{action:"claim-starter",slug:"szyfr"});
        claimed = true;
        return fulfill(route,200,{result:"unlocked"});
      }
      return fulfill(route,200,{enabled:true,code,keys:1,starter_slots:3,starters_free:claimed?1:2,
        counts:{total:1,rewarded:1,pending:0,rejected:0},games:games.map(g=>({...g,owned:g.owned || (claimed && g.slug==="szyfr")})),history:[],notifications:[]});
    }
    // No requests to real app API, even to local routes that could call a remote database.
    if (url.pathname.startsWith("/api/")) return fulfill(route,404,{});
    return route.continue();
  });
  const page = await context.newPage();
  const visible = locator => locator.waitFor({state:"visible",timeout:15000});
  const hidden = locator => locator.waitFor({state:"hidden",timeout:15000});
  async function noOverflow(width) {
    await page.setViewportSize({width,height:812});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1), "horizontal overflow at "+width);
  }
  async function changeSession(value,event) {
    await page.evaluate(({key,value,event})=>{
      if(value) localStorage.setItem(key,JSON.stringify(value)); else localStorage.removeItem(key);
      const channel=new BroadcastChannel(key);
      channel.postMessage({event,session:value});
      channel.close();
    },{key:storageKey,value,event});
  }
  await page.goto(origin+"/admin/polecenia");
  const stats = page.getByText("Wszystkie",{exact:true});
  await visible(stats);
  await visible(page.getByRole("heading",{name:"Monitoring programu"}));
  await visible(page.getByText("Potwierdzone, bez nagrody ponad 1 h",{exact:true}));
  await visible(page.getByText("Sprawdź kolejkę rozliczeń i harmonogram.",{exact:false}));
  for (const width of [375,390,430,1280]) await noOverflow(width);
  adminEnabled=false;
  await page.getByRole("button",{name:"Odśwież"}).click();
  await visible(page.getByText("Panel programu poleceń jest wyłączony w ustawieniach serwera."));
  await hidden(stats);
  adminEnabled=true;
  await page.getByRole("button",{name:"Odśwież"}).click();
  await visible(stats);
  let release;
  holdOwnerResponse = new Promise(resolve=>{release=resolve});
  const pending = page.waitForRequest(req=>req.url()===origin+"/api/admin/referrals");
  await page.getByRole("button",{name:"Odśwież"}).click();
  await pending;
  try {
    await changeSession(other,"SIGNED_IN");
    await visible(page.getByText("Tylko właściciel."));
    await hidden(stats);
  } finally { release(); holdOwnerResponse=null; }
  // Old owner's late response must not bring the statistics back.
  await page.waitForTimeout(300);
  assert.equal(await stats.count(),0);
  await changeSession(owner,"SIGNED_IN");
  await visible(stats);
  await changeSession(null,"SIGNED_OUT");
  await visible(page.getByText("Zaloguj się kontem właściciela."));
  await hidden(stats);
  console.log("OK admin: disabled/reenabled, account switch, late response, logout, mobile");

  await changeSession(owner,"SIGNED_IN");
  await page.goto(origin+"/profil/polecenia?gra=szyfr");
  await visible(page.getByText("Twój link polecający"));
  assert.equal(await page.locator("#ref-link").inputValue(),referralLink);
  for (const width of [375,390,430]) await noOverflow(width);
  await page.getByRole("button",{name:"Kopiuj link"}).click();
  assert.equal(await page.evaluate(()=>window.testClipboard),referralLink);
  await page.getByRole("button",{name:"Udostępnij link"}).click();
  assert.equal(await page.evaluate(()=>window.testShare.url),referralLink);
  await page.getByRole("button",{name:"Pokaż kod QR"}).click();
  const qr=page.getByRole("img",{name:"Kod QR indywidualnego linku polecającego"});
  await visible(qr);
  assert.match(await qr.getAttribute("src"),/^data:image\//);
  await page.getByRole("button",{name:"Potwierdź"}).click();
  await visible(page.getByRole("link",{name:"Zagraj: Szyfr"}));
  assert.equal(claimed,true);
  playerEnabled=false;
  await page.reload();
  await visible(page.getByText("Program poleceń nie jest jeszcze dostępny."));
  await hidden(page.locator("#ref-link"));
  console.log("OK player: mobile, copy/share, QR rendered, starter confirmation, disabled");
} finally { await browser.close(); }
