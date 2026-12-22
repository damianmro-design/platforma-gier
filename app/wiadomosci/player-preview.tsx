"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import FramedAvatar from "@/components/framed-avatar";
import MessagePlayerButton from "./message-player-button";
import type {ChatPlayer} from "@/lib/zagadaj-client";
export default function PlayerPreview({player}:{player:ChatPlayer}){
 const [expanded,setExpanded]=useState(false);
 const [frame,setFrame]=useState("classic");
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState("");
 const [status,setStatus]=useState("loading");
 const [revision,setRevision]=useState(0);
 useEffect(()=>{
  let active=true;setFrame("classic");if(!expanded)return;
  void(async()=>{try{
   const client=createPartyPlayAuthClient();
   const {data:before}=await client.auth.getUser();
   if(!before.user||before.user.is_anonymous||!active)return;
   const {data,error}=await client.rpc("zagraj_visible_profile_frame",{p_other:player.user_id});
   const {data:after}=await client.auth.getUser();
   if(active&&!error&&after.user?.id===before.user.id&&!after.user.is_anonymous&&typeof data==="string")setFrame(data);
  }catch{/* default frame */}})();
  return()=>{active=false;};
 },[expanded,player.user_id,revision]);
 useEffect(()=>{if(!expanded)return;let active=true;setStatus("loading");void (async()=>{try{const client=createPartyPlayAuthClient();const {data}=await client.auth.getUser();if(!data.user||data.user.is_anonymous)throw Error();const me=data.user.id;const [a,b]=[me,player.user_id].sort();const {data:row,error}=await client.from("zagraj_friendships").select("status,requested_by").eq("user_a",a).eq("user_b",b).maybeSingle();if(error)throw error;if(active)setStatus(!row?"none":row.status==="accepted"?"friend":row.requested_by===me?"outgoing":"incoming");}catch{if(active)setStatus("error");}})();return()=>{active=false;};},[expanded,player.user_id,revision]);
 useEffect(()=>{const refresh=()=>{setFrame("classic");setRevision(v=>v+1);};window.addEventListener("zagraj-friends-changed",refresh);const {data:listener}=createPartyPlayAuthClient().auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"||event==="SIGNED_IN")refresh();});return()=>{window.removeEventListener("zagraj-friends-changed",refresh);listener.subscription.unsubscribe();};},[]);
 async function request(action:"request"|"accept"|"remove"){if(busy)return;setBusy(true);setFeedback("");try{const {error}=await createPartyPlayAuthClient().rpc("zagraj_friend_action",{p_other:player.user_id,p_action:action});if(error)throw error;setFeedback("Status znajomości zaktualizowany.");window.dispatchEvent(new Event("zagraj-friends-changed"));}catch{setFeedback("Nie udało się zmienić znajomości.");}finally{setBusy(false);}}
 return <div className="rounded-2xl bg-white/[.04] p-3">
 <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center gap-3 text-left">
 <FramedAvatar id={player.avatar??"avatar-01"} size={40} frameId={frame} verifiedLevel={15}/>
 <span className="min-w-0 flex-1 truncate font-bold">{player.display_name}</span>
 <span className="text-xs text-violet-300">{expanded?"Zwiń":"Pokaż profil"}</span>
 </button>
 {expanded&&<div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3"><MessagePlayerButton playerId={player.user_id}/><Link href={"/gracz/"+encodeURIComponent(player.user_id)} className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-bold text-zinc-100 hover:bg-white/10">👤 Profil</Link>{status==="friend"?<p className="text-sm text-emerald-300">✓ Znajomi</p>:status==="loading"?<p>Sprawdzanie znajomości…</p>:status==="error"?<button onClick={()=>setRevision(v=>v+1)}>Ponów sprawdzanie</button>:<button type="button" disabled={busy} onClick={()=>void request(status==="incoming"?"accept":status==="outgoing"?"remove":"request")} className="rounded-full border border-violet-300/30 px-4 py-2.5 text-sm font-bold text-violet-200">{busy?"Zapisywanie…":status==="incoming"?"Akceptuj zaproszenie":status==="outgoing"?"Anuluj zaproszenie":"Dodaj do znajomych"}</button>}{feedback&&<p role="status" className="text-xs text-zinc-300">{feedback}</p>}</div>}
 </div>;
}
