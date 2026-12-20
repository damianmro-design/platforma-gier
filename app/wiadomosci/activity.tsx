"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function Activity(){
 const [enabled,setEnabled]=useState(false);
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  const client=createPartyPlayAuthClient();
  void client.from("zagadaj_settings").select("share_activity").maybeSingle().then(({data,error})=>{
   if(!active)return;
   if(error){setError("Nie udało się pobrać ustawień aktywności.");return;}
   setEnabled(data?.share_activity===true);setLoaded(true);
  });
  return()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!enabled||!loaded)return;
  const client=createPartyPlayAuthClient();
  const beat=()=>{if(document.visibilityState==="visible")void client.rpc("zagadaj_heartbeat").then(()=>{});};
  beat();const timer=setInterval(beat,45000);
  document.addEventListener("visibilitychange",beat);
  return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",beat);};
 },[enabled,loaded]);
 async function toggle(){
  setBusy(true);setError("");
  try{const {error}=await createPartyPlayAuthClient().rpc("zagadaj_share_activity",{p_share:!enabled});if(error)throw error;setEnabled(!enabled);}
  catch{setError("Nie udało się zmienić ustawienia.");}finally{setBusy(false);}
 }
 return <div className="space-y-2 rounded-xl border border-white/10 p-4"><label className="flex items-center gap-3"><input type="checkbox" checked={enabled} disabled={!loaded||busy} onChange={()=>void toggle()}/>Pokazuj aktywność w komunikatorze</label><p className="text-xs text-zinc-400">Widoczna dla rozmówców, jeśli przyjmujesz wiadomości. Możesz ją wyłączyć.</p>{error&&<p role="status" className="text-sm text-amber-200">{error}</p>}</div>;
}
