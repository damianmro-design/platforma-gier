import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";

test("zaGADAj message history and Realtime lifecycle", async t => {
  const dir = await mkdtemp(join(tmpdir(), "zagadaj-chat-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = await readFile(new URL("../../lib/zagadaj-client.ts", import.meta.url), "utf8");
  await writeFile(join(dir, "client.mjs"), stripTypeScriptTypes(source.replace("@/lib/partyplay-auth", "./auth.mjs")));
  await writeFile(join(dir, "auth.mjs"), `let client;
    export function setClient(next) { client=next; }
    export function createPartyPlayAuthClient() { return client; }`);
  const {setClient} = await import(pathToFileURL(join(dir,"auth.mjs")).href);
  const {getMessages, subscribeToChat, sendMessage, sendReply, markRead} =
    await import(pathToFileURL(join(dir,"client.mjs")).href);

  await t.test("history is scoped to one conversation, uses a strict cursor and displays oldest first", async () => {
    const calls = [];
    const rows = [{id: 42, body: "nowa"}, {id: 41, body: "starsza"}];
    const query = {
      select(...args) { calls.push(["select", ...args]); return this; },
      eq(...args) { calls.push(["eq", ...args]); return this; },
      order(...args) { calls.push(["order", ...args]); return this; },
      limit(...args) { calls.push(["limit", ...args]); return this; },
      lt(...args) { calls.push(["lt", ...args]); return this; },
      then(resolve) { resolve({data: [...rows], error: null}); }
    };
    setClient({from(table) { calls.push(["from", table]); return query; }});
    assert.deepEqual(await getMessages("conversation-a", 43), [rows[1], rows[0]]);
    assert.deepEqual(calls, [
      ["from", "zagadaj_messages"],
      ["select", "id,conversation_id,sender_id,body,created_at,reply_to_id"],
      ["eq", "conversation_id", "conversation-a"],
      ["order", "id", {ascending:false}], ["limit", 50], ["lt", "id", 43]
    ]);
  });

  await t.test("message and reply operations preserve conversation and reply IDs", async () => {
    const calls = [];
    setClient({rpc: async (name, args) => { calls.push([name,args]); return {data:43,error:null}; }});
    assert.equal(await sendMessage("a", "Cześć"), 43);
    assert.equal(await sendReply("a", "Hej", 42), 43);
    await markRead("a", 43);
    assert.deepEqual(calls, [
      ["zagadaj_send", {p_conversation:"a", p_body:"Cześć"}],
      ["zagadaj_send_reply", {p_conversation:"a", p_body:"Hej", p_reply:42}],
      ["zagadaj_mark_read", {p_conversation:"a", p_message:43}]
    ]);
    setClient({rpc: async () => ({data:null,error:{message:"denied"}})});
    await assert.rejects(sendMessage("b", "Cześć"), /Nie udało się/);
  });

  await t.test("Realtime invalidates only the chosen chat, refreshes after reconnect and is idempotently disposed", () => {
    let events, statuses, removed = 0, refreshed = 0;
    const observed = [];
    const channel = {
      on(event, filter, cb) {
        assert.equal(event, "postgres_changes");
        assert.deepEqual(filter, {event:"INSERT",schema:"public",table:"zagadaj_messages",filter:"conversation_id=eq.conversation-a"});
        events = cb;
        return this;
      },
      subscribe(cb) { statuses = cb; return this; }
    };
    setClient({
      channel(name) { assert.match(name, /^zagadaj:conversation-a:.+$/); return channel; },
      async removeChannel(value) { assert.equal(value, channel); removed++; }
    });
    const dispose = subscribeToChat("conversation-a", (...args) => {
      assert.equal(args.length, 0, "event data should not be trusted as UI state");
      refreshed++;
    }, status => observed.push(status));
    statuses("SUBSCRIBED");
    events({new:{id:99, body:"not rendered directly"}});
    statuses("CHANNEL_ERROR");
    statuses("SUBSCRIBED");
    assert.equal(refreshed, 3);
    assert.deepEqual(observed, ["SUBSCRIBED","CHANNEL_ERROR","SUBSCRIBED"]);
    dispose();
    dispose();
    events({new:{id:100}});
    statuses("SUBSCRIBED");
    assert.equal(removed, 1);
    assert.equal(refreshed, 3);
    assert.deepEqual(observed, ["SUBSCRIBED","CHANNEL_ERROR","SUBSCRIBED"]);
  });
});
