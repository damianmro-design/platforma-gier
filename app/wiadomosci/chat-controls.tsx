"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function ChatControls({id,user}:{id:string;user:string}){
 const [online,setOnline]=useState(false);
 const [muted,setMuted]=useState<boolean|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;let seq=0;
  const client=createPartyPlayAuthClient();
  const refresh=async()=>{
   const n=++seq;
   const {data,error}=await client.rpc("zagadaj_is_active",{p_conversation:id});
   if(active&&n===seq)setOnline(!error&&data===true);
   if(document.visibilityState==="visible")await client.rpc("zagadaj_heartbeat");
  };
  setOnline(false);setMuted(null);
  void client.from("zagadaj_mutes").select("conversation_id").eq("user_id",user).eq("conversation_id",id).maybeSingle().then(({data,error})=>{if(active&&!error)setMuted(!!data);});
  const tick=()=>{if(document.visibilityState==="visible")void refresh().catch(()=>{if(active)setOnline(false);});};
  tick();const timer=setInterval(tick,45000);
  document.addEventListener("visibilitychange",tick);
  return()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
 },[id,user]);
 async function toggle(){
  if(muted===null||busy)return;
  setBusy(true);setError("");
  try{const {error}=await createPartyPlayAuthClient().rpc("zagadaj_set_mute",{p_conversation:id,p_mute:!muted});if(error)throw error;setMuted(!muted);}
  catch{setError("Nie udało się zapisać ustawienia.");}finally{setBusy(false);}
 }
 return <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="flex items-center gap-2 text-zinc-300"><span aria-hidden className={"h-2 w-2 rounded-full "+(online?"bg-green-500":"bg-zinc-500")}/>{online?"Aktywny teraz":"Brak informacji o aktywności"}</span><button disabled={busy||muted===null} onClick={()=>void toggle()} aria-pressed={muted??false} className="rounded-lg border border-white/10 px-3 py-2">{muted?"Włącz powiadomienia":"Wycisz powiadomienia"}</button>{error&&<p role="status">{error}</p>}</div>;
}
