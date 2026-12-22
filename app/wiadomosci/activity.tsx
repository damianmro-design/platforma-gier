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
 return <div className="space-y-1 rounded-2xl bg-white/[.04] p-4"><label className="flex cursor-pointer items-center gap-3 text-sm font-bold"><input type="checkbox" className="accent-violet-500" checked={enabled} disabled={!loaded||busy} onChange={()=>void toggle()}/>Pokazuj, kiedy jestem aktywny</label><p className="pl-7 text-xs text-zinc-400">Rozmówcy zobaczą zieloną kropkę i „pisze…”. Działa, gdy przyjmujesz wiadomości.</p>{error&&<p role="status" className="text-sm text-amber-200">{error}</p>}</div>;
}
