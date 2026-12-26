// Pełna ścieżka na prawdziwym Supabase Auth, tylko w jednorazowym lokalnym środowisku CI.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const URL_ = "http://127.0.0.1:54321", MAIL = "http://127.0.0.1:54324";
const { REFERRAL_ISOLATED_STACK, LOCAL_ANON_KEY, LOCAL_SERVICE_KEY } = process.env;
assert.equal(REFERRAL_ISOLATED_STACK, "1", "Tylko odizolowane środowisko.");
const make = (key) => createClient(URL_, key, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = make(LOCAL_SERVICE_KEY);
const rpc = async (name, args) => {
  const { data, error } = await admin.rpc(name, args);
  assert.equal(error, null, `${name}: ${error?.message}`);
  return data;
};
const step = (text) => console.log("OK:", text);

async function signUp(email, code) {
  const client = make(LOCAL_ANON_KEY);
  const { data, error } = await client.auth.signUp({ email, password: "synthetic-Pass-123", ...(code ? { options: { data: { zagraj_referral_candidate: code } } } : {}) });
  assert.equal(error, null, error?.message);
  return data.user.id;
}
async function confirmByMail(email) {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    if (list.messages?.length) {
      const mail = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      const link = mail.HTML.match(/href="([^"]+\/verify[^"]+)"/)[1].replaceAll("&amp;", "&");
      const response = await fetch(link, { redirect: "manual" });
      assert.match(response.headers.get("location") ?? "", /access_token=/, "link z e-maila potwierdza konto");
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.fail(`Brak e-maila do ${email}`);
}
const batch = () => rpc("zagraj_process_referral_batch", { p_limit: 25 });
const access = async (user, slug) => (await rpc("zagraj_host_access", { p_user: user, p_slug: slug })).access;

const host = await signUp("host@example.com");
await confirmByMail("host@example.com");
const code = (await rpc("zagraj_referral_dashboard", { p_user: host })).code;
assert.match(code, /^[A-Z0-9]{32}$/);
step("gospodarz założył i potwierdził konto, ma kod");

const friend = await signUp("friend@example.com", code);
assert.equal((await batch()).processed, 0);
assert.equal((await rpc("zagraj_referral_admin_summary")).awaiting_email, 1);
step("bez potwierdzenia e-maila nie ma nagrody");

await confirmByMail("friend@example.com");
assert.equal((await batch()).processed, 1);
assert.equal((await batch()).processed, 0);
assert.equal((await rpc("zagraj_referral_dashboard", { p_user: host })).keys, 1);
step("po kliknięciu linku gospodarz dostaje dokładnie 1 Klucz");

for (const slug of ["szyfr", "tylko-my", "va-banque"]) {
  assert.equal(await access(host, slug), "starter_available");
  assert.equal(await rpc("zagraj_claim_starter_game", { p_user: host, p_slug: slug }), "unlocked");
  assert.equal(await access(host, slug), "allowed");
}
assert.equal(await access(host, "akta-nocy"), "locked");
assert.equal(await rpc("zagraj_redeem_game_key", { p_user: host, p_slug: "akta-nocy" }), "unlocked");
assert.equal(await access(host, "akta-nocy"), "allowed");
assert.equal(await access(host, "floor-party"), "allowed");
step("3 wybrane gry, czwarta za Klucz, Zasięg zawsze");

// Ponowna rejestracja tym samym adresem nie tworzy drugiego polecenia.
// Zależnie od ustawień Supabase zwraca błąd albo pozorny sukces; liczy się stan bazy.
await make(LOCAL_ANON_KEY).auth.signUp({ email: "friend@example.com", password: "synthetic-Pass-123", options: { data: { zagraj_referral_candidate: code } } });
assert.equal((await rpc("zagraj_referral_admin_summary")).referrals.total, 1);
step("ten sam adres nie daje drugiego polecenia");
await signUp("friend+2@example.com", code);
await confirmByMail("friend+2@example.com");
await batch();
assert.equal((await rpc("zagraj_referral_admin_summary")).referrals.rejected, 1);
step("druga rejestracja tej samej skrzynki odrzucona");

// Konto dodane przez serwer auth z dostawcą google, tak jak po powrocie z Google (bez samego ekranu Google).
const { data: google, error: googleError } = await admin.auth.admin.createUser({ email: "google@example.com", email_confirm: true, app_metadata: { provider: "google", providers: ["google"] } });
assert.equal(googleError, null);
assert.equal(await rpc("zagraj_claim_oauth_referral", { p_user: google.user.id, p_candidates: code }), true);
assert.equal(await rpc("zagraj_claim_oauth_referral", { p_user: friend, p_candidates: code }), false);
assert.equal((await batch()).processed, 1);
step("konto Google przypisane i nagrodzone");

// Polowanie: gość na prawdziwym koncie anonimowym, insert przez API z RLS.
const guest = make(LOCAL_ANON_KEY);
const { data: anonymous, error: anonymousError } = await guest.auth.signInAnonymously();
assert.equal(anonymousError, null, anonymousError?.message);
const create = (client, user, name) => client.from("games").insert({ code: name, host_user_id: user });
for (const name of ["AAA1", "AAA2", "AAA3"]) assert.equal((await create(guest, anonymous.user.id, name)).error, null);
assert.match((await create(guest, anonymous.user.id, "AAA4")).error.message, /ZAGRAJ_HOST_LOGIN_REQUIRED/);
const player = make(LOCAL_ANON_KEY);
await player.auth.signInWithPassword({ email: "friend@example.com", password: "synthetic-Pass-123" });
assert.match((await create(player, friend, "BBB1")).error.message, /ZAGRAJ_HOST_STARTER_AVAILABLE/);
await rpc("zagraj_claim_starter_game", { p_user: friend, p_slug: "polowanie-na-milionera" });
assert.equal((await create(player, friend, "BBB2")).error, null);
step("Polowanie: 3 gry gościa, wybór gry na koncie");

for (const client of [make(LOCAL_ANON_KEY), player]) {
  assert.ok((await client.rpc("zagraj_claim_starter_game", { p_user: friend, p_slug: "szyfr" })).error);
  assert.ok((await client.rpc("zagraj_referral_admin_summary")).error);
  assert.ok((await client.from("zagraj_referral_key_ledger").insert({ user_id: friend, source_key: "x", amount: 1 })).error);
  assert.ok((await client.from("zagraj_referrals").select("*")).error);
}
step("gracz nie może sam przyznać sobie nagród ani czytać poleceń");
