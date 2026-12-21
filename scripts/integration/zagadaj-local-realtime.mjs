// Run only against the disposable CLI stack in the isolated review workflow.
// The test never uses admin credentials or an existing account.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";

const url = "http://127.0.0.1:54321";
const publicKey = process.env.ZAGADAJ_LOCAL_PUBLIC_KEY;
const mode = process.env.ZAGADAJ_TEST_MODE;
assert.equal(process.env.ZAGADAJ_ISOLATED_STACK, "1", "Explicit isolated-stack opt-in required");
assert.ok(publicKey, "Supply the local public API key");
assert.ok(["functional", "realtime"].includes(mode), "Select functional or realtime test mode");
// This workflow pins CLI 2.39.2, which uses a legacy anon JWT.
// Refuse other roles and secret keys before creating any client.
let role;
try { role = JSON.parse(Buffer.from(publicKey.split(".")[1], "base64url").toString()).role; } catch {}
assert.equal(role, "anon", "Only the legacy local anon API key is accepted");

const clients = [];
const run = randomUUID();
function checked(result, operation) {
  if (result.error) throw new Error(operation + " failed (" + (result.error.code ?? "unknown") + ")");
  return result.data;
}
async function rpc(client, name, args = {}) {
  return checked(await client.rpc(name, args), name);
}
async function account(label) {
  const client = createClient(url, publicKey, {
    auth: { persistSession:false, autoRefreshToken:false, detectSessionInUrl:false }
  });
  clients.push(client);
  const credentials = {email: "review-" + label + "-" + run + "@example.test", password: randomUUID()};
  const signedUp = checked(await client.auth.signUp(credentials), "local signup");
  assert.ok(signedUp.session, "Local signup must not require email confirmation");
  checked(await client.auth.signOut({scope:"local"}), "local signout");
  const session = checked(await client.auth.signInWithPassword(credentials), "local password login");
  const verified = checked(await client.auth.getUser(), "local getUser");
  assert.ok(verified.user && !verified.user.is_anonymous);
  assert.equal(verified.user.id, session.user.id);
  checked(await client.from("player_profiles").insert({
    user_id:verified.user.id, display_name:"Review " + label, avatar:"avatar-01"
  }), "local profile fixture");
  await rpc(client, "zagadaj_set_privacy", {p_mode:"everyone"});
  return {client, id:verified.user.id};
}
async function until(predicate, description, ms=15000) {
  const deadline=Date.now()+ms;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error(description + " timed out");
    await sleep(100);
  }
}
async function watch(client, conversation) {
  const events=[];
  let status;
  const session=checked(await client.auth.getSession(), "Realtime session");
  assert.ok(session.session?.access_token);
  await client.realtime.setAuth(session.session.access_token);
  const channel=client.channel("review:" + randomUUID())
    .on("postgres_changes", {
      event:"INSERT", schema:"public", table:"zagadaj_messages",
      filter:"conversation_id=eq." + conversation
    }, payload => events.push(payload.new))
    .subscribe(next => {status=next;});
  await until(() => status === "SUBSCRIBED", "Realtime subscription");
  console.log("PASS: channel subscribed");
  return {events, channel, status:() => status};
}
async function read(client, conversation) {
  return checked(await client.from("zagadaj_messages")
    .select("id,conversation_id,sender_id,body,reply_to_id")
    .eq("conversation_id",conversation).order("id"), "message history");
}

async function functionalReview(a, b, c, privateChat, controlChat) {
  const first=await rpc(a.client,"zagadaj_send",{p_conversation:privateChat,p_body:"Review message A"});
  assert.ok((await read(b.client,privateChat)).some(e=>Number(e.id)===Number(first)), "Recipient history must contain sent message");
  const reply=await rpc(b.client,"zagadaj_send_reply",{p_conversation:privateChat,p_body:"Review reply B",p_reply:first});
  assert.deepEqual((await read(a.client,privateChat)).map(m=>Number(m.id)),[Number(first),Number(reply)]);
  const control=await rpc(a.client,"zagadaj_send",{p_conversation:controlChat,p_body:"Review control"});
  assert.ok((await read(c.client,controlChat)).some(e=>Number(e.id)===Number(control)));
  assert.deepEqual(await read(c.client,privateChat),[]);
  const denied=await c.client.rpc("zagadaj_send",{p_conversation:privateChat,p_body:"Review denied"});
  assert.ok(denied.error,"Outsider send should be denied");
  console.log("PASS: messages, replies, history and outsider isolation");

  assert.equal(Number(await rpc(b.client,"zagadaj_unread_count")),1);
  await rpc(b.client,"zagadaj_mark_read",{p_conversation:privateChat,p_message:reply});
  assert.equal(Number(await rpc(b.client,"zagadaj_unread_count")),0);
  await rpc(b.client,"zagadaj_set_block",{p_other:a.id,p_block:true});
  const blocked=await a.client.rpc("zagadaj_send",{p_conversation:privateChat,p_body:"Review blocked"});
  assert.ok(blocked.error,"Blocked sender should be denied");
  assert.equal((await read(b.client,privateChat)).length,2,"Blocking must retain existing history");
  console.log("PASS: unread state, mark as read and blocking");
}

async function realtimeReview(a, b, c, privateChat, controlChat) {
  const receiver=await watch(b.client,privateChat);
  const outsider=await watch(c.client,privateChat);
  const positiveControl=await watch(c.client,controlChat);
  const sender=await watch(a.client,privateChat);

  await sleep(2000); // Allow local replication subscription setup to settle.
  const first=await rpc(a.client,"zagadaj_send",{p_conversation:privateChat,p_body:"Review realtime A"});
  assert.ok((await read(b.client,privateChat)).some(e=>Number(e.id)===Number(first)), "Recipient REST history must contain sent message");
  console.log("PASS: recipient REST history");
  await until(() => receiver.events.some(e=>Number(e.id)===Number(first)), "A to B delivery", 30000);
  assert.ok(receiver.events.some(e=>e.body==="Review realtime A" && e.sender_id===a.id));
  const reply=await rpc(b.client,"zagadaj_send_reply",{p_conversation:privateChat,p_body:"Review realtime B",p_reply:first});
  await until(() => sender.events.some(e=>Number(e.id)===Number(reply)), "B to A delivery");
  assert.ok(sender.events.some(e=>e.body==="Review realtime B" && Number(e.reply_to_id)===Number(first)));
  const control=await rpc(a.client,"zagadaj_send",{p_conversation:controlChat,p_body:"Review realtime control"});
  await until(() => positiveControl.events.some(e=>Number(e.id)===Number(control)), "outsider positive control");
  await sleep(3000);
  for (const watcher of [receiver,outsider,positiveControl,sender]) assert.equal(watcher.status(),"SUBSCRIBED");
  assert.equal(outsider.events.length,0,"Unrelated subscriber received private events");
  console.log("PASS: bidirectional realtime delivery and outsider isolation");
}

try {
  const a=await account("A"), b=await account("B"), c=await account("C");
  assert.equal(new Set([a.id,b.id,c.id]).size,3);
  console.log("PASS: three independent real Auth sessions");
  const privateChat=await rpc(a.client,"zagadaj_open",{p_recipient:b.id});
  const controlChat=await rpc(a.client,"zagadaj_open",{p_recipient:c.id});
  assert.notEqual(privateChat,controlChat);
  if (mode === "functional") await functionalReview(a,b,c,privateChat,controlChat);
  else await realtimeReview(a,b,c,privateChat,controlChat);
} finally {
  for (const client of clients) {
    await client.removeAllChannels();
    await client.auth.signOut({scope:"local"});
    client.realtime.disconnect();
  }
}
