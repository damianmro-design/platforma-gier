"use client";
import {useEffect,useState,useRef} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function NotificationPreferences({user}:{user:string}){
 const [enabled,setEnabled]=useState<boolean|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [revision,setRevision]=useState(0);
 const alive=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{let active=true;setEnabled(null);setError("");void(async()=>{try{const client=createPartyPlayAuthClient();const {data:auth}=await client.auth.getUser();if(auth.user?.id!==user||auth.user.is_anonymous)throw Error();const {data,error}=await client.from("zagraj_notification_preferences").select("friendship").eq("user_id",user).maybeSingle();if(error)throw error;if(active)setEnabled(data?.friendship??true);}catch{if(active)setError("Nie udało się pobrać ustawień.");}})();return()=>{active=false;};},[user,revision]);
 async function save(next:boolean){if(busy||enabled===null)return;setBusy(true);setError("");try{const client=createPartyPlayAuthClient();const {data:auth}=await client.auth.getUser();if(auth.user?.id!==user||auth.user.is_anonymous)throw Error();const {error}=await client.rpc("zagraj_set_notification_preferences",{p_friendship:next});if(error)throw error;if(alive.current)setEnabled(next);}catch{if(alive.current)setError("Nie udało się zapisać ustawień.");}finally{if(alive.current)setBusy(false);}}
 return <details className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer font-bold">Ustawienia powiadomień</summary><div className="mt-3 space-y-3"><label className="flex items-center gap-3"><input type="checkbox" checked={enabled===true} disabled={busy||enabled===null} onChange={e=>void save(e.target.checked)}/> Zaproszenia do znajomych i ich akceptacja</label><p className="text-sm text-zinc-400">Wyłączenie dotyczy nowych powiadomień, nie samych zaproszeń.</p>{busy&&<p role="status">Zapisywanie…</p>}{error&&<p role="alert">{error} <button type="button" onClick={()=>setRevision(v=>v+1)}>Ponów odczyt</button></p>}</div></details>;
}
