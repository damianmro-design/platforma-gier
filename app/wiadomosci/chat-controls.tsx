"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";

/** Status rozmówcy („Aktywny teraz”) i wyciszenie rozmowy, do pokazania w nagłówku czatu. */
export function useChatStatus(id:string,user:string){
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
  if(!user)return()=>{active=false;};
  void client.from("zagadaj_mutes").select("conversation_id").eq("user_id",user).eq("conversation_id",id).maybeSingle().then(({data,error})=>{if(active&&!error)setMuted(!!data);});
  const tick=()=>{if(document.visibilityState==="visible")void refresh().catch(()=>{if(active)setOnline(false);});};
  tick();const timer=setInterval(tick,45000);
  document.addEventListener("visibilitychange",tick);
  return()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
 },[id,user]);
 async function toggleMute(){
  if(muted===null||busy)return;
  setBusy(true);setError("");
  try{const {error}=await createPartyPlayAuthClient().rpc("zagadaj_set_mute",{p_conversation:id,p_mute:!muted});if(error)throw error;setMuted(!muted);}
  catch{setError("Nie udało się zapisać ustawienia.");}finally{setBusy(false);}
 }
 return {online,muted,busy,error,toggleMute};
}
