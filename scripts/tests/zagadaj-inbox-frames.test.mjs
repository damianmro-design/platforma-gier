import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";

test("inbox loads authorized profile frames and safely falls back", async (t) => {
 const dir = await mkdtemp(join(tmpdir(), "zagraj-inbox-"));
 t.after(() => rm(dir, { recursive: true, force: true }));
 const source = await readFile(new URL("../../lib/zagadaj-client.ts", import.meta.url), "utf8");
 await writeFile(join(dir, "client.mjs"), stripTypeScriptTypes(source.replace("@/lib/partyplay-auth", "./auth.mjs")));
 await writeFile(join(dir, "auth.mjs"), `let handler;
 export function setHandler(fn){handler=fn;}
 export function createPartyPlayAuthClient(){return {rpc:(name,args)=>handler(name,args)};}`);
 const {setHandler} = await import(pathToFileURL(join(dir,"auth.mjs")).href);
 const {getInbox} = await import(pathToFileURL(join(dir,"client.mjs")).href);
 const rows = [
  {conversation_id:"c1",other_id:"a",display_name:"A",unread_count:2},
  {conversation_id:"c2",other_id:"b",display_name:"B",unread_count:0},
  {conversation_id:"c3",other_id:"a",display_name:"A",unread_count:1}
 ];
 await t.test("one batch per page, deduplicated IDs, preserves order and unread counts", async () => {
  const calls=[];
  setHandler(async (name,args)=>{
   calls.push([name,args]);
   return {data:name==="zagadaj_inbox"?rows:[{user_id:"a",frame_id:"gold"}],error:null};
  });
  assert.deepEqual(await getInbox(30),rows.map(r=>({...r,frame_id:r.other_id==="a"?"gold":"classic"})));
  assert.deepEqual(calls,[["zagadaj_inbox",{p_limit:30,p_offset:30}],["zagraj_visible_profile_frames",{p_users:["a","b"]}]]);
 });
 await t.test("missing frame migration does not prevent reading messages",async()=>{
  setHandler(async name=>name==="zagadaj_inbox"?{data:rows,error:null}:{data:null,error:{message:"missing function"}});
  assert.deepEqual(await getInbox(),rows.map(r=>({...r,frame_id:"classic"})));
 });
 await t.test("empty page makes no extra RPC",async()=>{
  const calls=[];
  setHandler(async name=>{calls.push(name);return {data:[],error:null};});
  assert.deepEqual(await getInbox(),[]);
  assert.deepEqual(calls,["zagadaj_inbox"]);
 });
 await t.test("inbox errors still propagate",async()=>{
  setHandler(async()=>({data:null,error:{message:"denied"}}));
  await assert.rejects(getInbox(),/Nie udało się/);
 });
});
