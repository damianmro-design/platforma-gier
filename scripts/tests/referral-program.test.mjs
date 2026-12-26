import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { buildReferralSql, TARGET } from "../build-referral-sql.mjs";
import { referralConfigWarnings } from "../../lib/referral-admin.mjs";

const read = (path) => readFileSync(path, "utf8");

test("consolidated migration matches its source files", () => {
  assert.equal(readFileSync(TARGET, "utf8"), buildReferralSql(), "Uruchom: node scripts/build-referral-sql.mjs");
});

test("functions reading auth.users run as definer and stay closed to clients", () => {
  const functions = buildReferralSql().match(/create (?:or replace )?function public\.[\s\S]+?\n\$\$;/g);
  assert.ok(functions.length >= 14);
  for (const body of functions) {
    const name = body.match(/function public\.(\w+)/)[1];
    if (/auth\.users/.test(body)) assert.match(body, /security definer/, name);
    assert.match(body, /set search_path=''/, name);
    // Jedyna funkcja dla zalogowanych: sama sprawdza właściciela i weryfikację dwuetapową.
    if (name === "zagraj_referral_admin_retry") { assert.match(body, /OWNER_REQUIRED[\s\S]*MFA_REQUIRED/); continue; }
    assert.match(buildReferralSql(), new RegExp(`revoke all on function [^;]*public\\.${name}\\([^;]*from public,anon,authenticated;`), name);
  }
});

test("every room creation path checks access, only a verified rematch skips it", () => {
  const users = execFileSync("grep", ["-rlE", "createRematchRoomServer|createTvRoom", "app", "lib", "components"], { encoding: "utf8" }).trim().split("\n").sort();
  assert.deepEqual(users, ["app/api/pilot/[code]/route.ts", "lib/platform-room-create.ts", "lib/tv-room.ts"]);
  const pilot = read("app/api/pilot/[code]/route.ts");
  const rematch = pilot.indexOf("await createTvRoom()");
  assert.ok(pilot.lastIndexOf("isPlatformRoomHost(code, hostToken)", rematch) > 0);
  assert.ok(pilot.lastIndexOf('game?.mode !== "game_over"', rematch) > 0);
  // Zwykły <form action={createRoom}> nie przekazuje sesji, więc przy włączonej blokadzie odcinałby gospodarza.
  const direct = spawnSync("grep", ["-rlE", "action=\\{(createRoom|start[A-Za-z]*Game)\\}", "app", "components"], { encoding: "utf8" });
  assert.equal(direct.stdout, "");
});

test("Google attribution uses the verified session and the server cookie only", () => {
  const route = read("app/api/account/referral-claim/route.ts");
  assert.match(route, /getPartyPlayUserFromAccessToken/);
  assert.match(route, /p_user: user\.id/);
  assert.doesNotMatch(route, /request\.json\(|searchParams/);
});

test("room creation outside the forms always passes the player session", () => {
  const calls = spawnSync("grep", ["-rhoE", "createPlatformRoomServer\\([^;]*", "app"], { encoding: "utf8" }).stdout.trim().split("\n");
  assert.ok(calls.length >= 5);
  for (const call of calls) assert.match(call, /accessToken/, call);
});

test("admin endpoint is owner only and the retry goes through the audited RPC", () => {
  const route = read("app/api/admin/referrals/route.ts");
  assert.ok(route.indexOf('context.access.role !== "owner"') < route.indexOf(".rpc("));
  assert.doesNotMatch(route, /export async function (PUT|PATCH|DELETE)/);
  // Ponowienie idzie tokenem właściciela, żeby baza sama sprawdziła rolę i weryfikację dwuetapową.
  assert.match(route, /context\.client\.rpc\("zagraj_referral_admin_retry"/);
  const summary = read("docs/sql/zagraj-referrals-admin-summary-review.sql");
  // referrer_id is used only for grouping; it must never leave the aggregate CTE.
  assert.match(summary, /group by referrer_id/);
  const output = summary.slice(summary.indexOf("select jsonb_build_object("));
  assert.doesNotMatch(output, /email[^_]*\bas\b|referrer_id|raw_user_meta_data/);
});

test("configuration warnings describe every mismatch and stay silent when coherent", () => {
  const off = { capture_enabled: false, rewards_enabled: false, hosting_gate_enabled: false, guest_plays: 3, starter_slots: 3, open_slugs: [], overflow_tokens: 100 };
  const on = { ...off, capture_enabled: true, rewards_enabled: true, hosting_gate_enabled: true };
  const appOff = { capture: false, panel: false, hostGate: false, serverOnlyRooms: false };
  const appOn = { capture: true, panel: true, hostGate: true, serverOnlyRooms: true };
  assert.deepEqual(referralConfigWarnings(appOff, off), []);
  assert.deepEqual(referralConfigWarnings(appOn, on), []);
  assert.equal(referralConfigWarnings(appOn, off).length, 3);
  assert.equal(referralConfigWarnings(appOff, on).length, 3);
  assert.match(referralConfigWarnings({ ...appOn, serverOnlyRooms: false }, on)[0], /server-only/);
  assert.equal(referralConfigWarnings(appOff, null).length, 1);
});
