"use client";
import {useEffect,useRef,useState} from "react";
import FramedAvatar from "./framed-avatar";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {getProfileFrames,resolveProfileFrame} from "@/lib/zagraj-profile-frames";
export default function ProfileFramePicker({verifiedLevel,avatar,onSelected}:{verifiedLevel:number|null;avatar:string;onSelected:(id:string)=>void}){
 const [owner,setOwner]=useState<string|null>(null);
 const [selected,setSelected]=useState("classic");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 const [showRanking,setShowRanking]=useState(false);
 const generation=useRef(0);
 const identity=useRef<string|null>(null);
 const callback=useRef(onSelected);
 useEffect(()=>{callback.current=onSelected;},[onSelected]);
 useEffect(()=>{
  let active=true;
  const client=createPartyPlayAuthClient();
  function reset(id:string|null){
   const seq=++generation.current;
   identity.current=id;
   setOwner(null);setReady(false);setBusy(false);setError("");setSelected("classic");setShowRanking(false);callback.current("classic");
   if(!id)return;
   void (async()=>{
    try{
     const {data:row,error}=await client.from("zagraj_profile_frame_selection").select("frame_id,show_in_ranking").eq("user_id",id).maybeSingle();
     if(error)throw error;
     const {data:check}=await client.auth.getUser();
     if(active&&generation.current===seq&&check.user?.id===id&&!check.user.is_anonymous){
      setOwner(id);setShowRanking(row?.show_in_ranking===true);setSelected(row?.frame_id??"classic");callback.current(row?.frame_id??"classic");setReady(true);
     }
    }catch{if(active&&generation.current===seq)setError("Wybór ramek chwilowo niedostępny.");}
   })();
  }
  const initial=generation.current;
  const {data:listener}=client.auth.onAuthStateChange((_e,s)=>{
   const id=s?.user&&!s.user.is_anonymous?s.user.id:null;
   if(id!==identity.current||_e==="INITIAL_SESSION")queueMicrotask(()=>{if(active)reset(id);});
  });
  void client.auth.getUser().then(({data})=>{if(active&&generation.current===initial)reset(data.user&&!data.user.is_anonymous?data.user.id:null);}).catch(()=>{});
  return()=>{active=false;++generation.current;listener.subscription.unsubscribe();};
 },[]);
 async function save(kind:"frame"|"ranking",value:string|boolean){
  if(!ready||busy||!owner||(kind==="frame"&&verifiedLevel===null))return;
  const seq=generation.current;
  setBusy(true);setError("");
  try{
   const client=createPartyPlayAuthClient();
   const {data}=await client.auth.getUser();
   if(generation.current!==seq||data.user?.id!==owner||data.user.is_anonymous)return;
   const result=kind==="frame"?await client.rpc("zagraj_select_profile_frame",{p_frame:value}):await client.rpc("zagraj_set_ranking_frame_visibility",{p_show:value});
   if(result.error)throw result.error;
   const {data:check}=await client.auth.getUser();
   if(generation.current!==seq||check.user?.id!==owner||check.user.is_anonymous)return;
   if(kind==="frame"){setSelected(String(value));callback.current(String(value));}else setShowRanking(value===true);
  }catch{if(generation.current===seq)setError("Nie udało się zapisać ustawienia.");}
  finally{if(generation.current===seq)setBusy(false);}
 }
 const choose=(id:string)=>save("frame",id);
 const toggleRanking=(next:boolean)=>save("ranking",next);
 const frames=getProfileFrames(verifiedLevel??1);
 const current=resolveProfileFrame(selected,verifiedLevel??1);
 return <section className="mt-7 rounded-2xl border border-white/10 p-4"><h2 className="text-lg font-black">Moja kolekcja · Ramki</h2><p className="text-sm text-zinc-400">{frames.filter(f=>f.unlocked).length}/{frames.length} dostępnych</p>{verifiedLevel===null&&<p className="text-xs text-zinc-400">Podgląd. Synchronizacja nagród niepotwierdzona.</p>}<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{frames.map(f=><button type="button" key={f.id} disabled={!ready||busy||verifiedLevel===null||!f.unlocked} aria-pressed={current.id===f.id} onClick={()=>void choose(f.id)} className="rounded-xl border border-white/10 p-3 text-center disabled:opacity-50"><span className="mb-2 block"><FramedAvatar id={avatar} size={44} frameId={f.id} verifiedLevel={15}/></span><strong className="block text-sm">{f.label}</strong><small>{!f.unlocked?"🔒 Poziom "+f.unlockLevel:current.id===f.id?"Aktywna":"Dostępna"}</small></button>)}</div><label className="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" checked={showRanking} disabled={!ready||busy} onChange={e=>void toggleRanking(e.target.checked)}/>Pokazuj moją ramkę w rankingu</label>{error&&<p role="status" className="mt-2 text-sm text-amber-200">{error}</p>}</section>;
}
