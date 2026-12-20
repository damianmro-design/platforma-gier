"use client";
import {useEffect,useState} from "react";
import FramedAvatar from "./framed-avatar";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {getProfileFrames,resolveProfileFrame} from "@/lib/zagraj-profile-frames";
export default function ProfileFramePicker({verifiedLevel,avatar,onSelected}:{verifiedLevel:number|null;avatar:string;onSelected:(id:string)=>void}){
 const [owner,setOwner]=useState<string|null>(null);
 const [selected,setSelected]=useState("classic");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;const client=createPartyPlayAuthClient();const {data:listener}=client.auth.onAuthStateChange((_e,s)=>{if(!s?.user||s.user.is_anonymous){setReady(false);setOwner(null);setSelected("classic");}});void(async()=>{try{const {data}=await client.auth.getUser();if(!active||!data.user||data.user.is_anonymous)return;const id=data.user.id;const {data:row,error}=await client.from("zagraj_profile_frame_selection").select("frame_id").eq("user_id",id).maybeSingle();if(error)throw error;const {data:check}=await client.auth.getUser();if(active&&check.user?.id===id){setOwner(id);setSelected(row?.frame_id??"classic");onSelected(row?.frame_id??"classic");setReady(true);}}catch{if(active)setError("Wybór ramek chwilowo niedostępny.");}})();return()=>{active=false;listener.subscription.unsubscribe();};},[]);
 async function choose(id:string){if(!ready||busy||verifiedLevel===null||!owner)return;setBusy(true);setError("");try{const client=createPartyPlayAuthClient();const {data}=await client.auth.getUser();if(data.user?.id!==owner||data.user.is_anonymous)throw Error();const {error}=await client.rpc("zagraj_select_profile_frame",{p_frame:id});if(error)throw error;setSelected(id);onSelected(id);}catch{setError("Nie udało się zapisać ramki.");}finally{setBusy(false);}}
 const frames=getProfileFrames(verifiedLevel??1);
 const current=resolveProfileFrame(selected,verifiedLevel??1);
 return <section className="mt-7 rounded-2xl border border-white/10 p-4"><h2 className="text-lg font-black">Moja kolekcja · Ramki</h2><p className="text-sm text-zinc-400">{frames.filter(f=>f.unlocked).length}/{frames.length} dostępnych</p>{verifiedLevel===null&&<p className="text-xs text-zinc-400">Podgląd. Synchronizacja nagród niepotwierdzona.</p>}<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{frames.map(f=><button type="button" key={f.id} disabled={!ready||busy||verifiedLevel===null||!f.unlocked} aria-pressed={current.id===f.id} onClick={()=>void choose(f.id)} className="rounded-xl border border-white/10 p-3 text-center disabled:opacity-50"><span className="mb-2 block"><FramedAvatar id={avatar} size={44} frameId={f.id} verifiedLevel={15}/></span><strong className="block text-sm">{f.label}</strong><small>{!f.unlocked?"🔒 Poziom "+f.unlockLevel:current.id===f.id?"Aktywna":"Dostępna"}</small></button>)}</div>{error&&<p role="status" className="mt-2 text-sm text-amber-200">{error}</p>}</section>;
}
