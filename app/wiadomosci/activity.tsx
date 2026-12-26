"use client";
import {useEffect,useState} from "react";
import {ACTIVITY_CHANGED} from "@/components/activity-heartbeat";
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
 async function toggle(){
  setBusy(true);setError("");
  try{const {error}=await createPartyPlayAuthClient().rpc("zagadaj_share_activity",{p_share:!enabled});if(error)throw error;setEnabled(!enabled);window.dispatchEvent(new CustomEvent(ACTIVITY_CHANGED,{detail:!enabled}));}
  catch{setError("Nie udało się zmienić ustawienia.");}finally{setBusy(false);}
 }
 return <div className="space-y-1 rounded-2xl bg-white/[.04] p-4"><label className="flex cursor-pointer items-center gap-3 text-sm font-bold"><input type="checkbox" className="accent-violet-500" checked={enabled} disabled={!loaded||busy} onChange={()=>void toggle()}/>Pokazuj, kiedy jestem aktywny</label><p className="pl-7 text-xs text-zinc-400">Znajomi i rozmówcy zobaczą zieloną kropkę i „pisze…”. Możesz to wyłączyć w każdej chwili.</p>{error&&<p role="status" className="text-sm text-amber-200">{error}</p>}</div>;
}
