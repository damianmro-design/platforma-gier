"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {setBlock} from "@/lib/zagadaj-client";
type Blocked={other_id:string;display_name:string;avatar:string|null};
export default function BlockedPlayers(){
 const [expanded,setExpanded]=useState(false);
 const [rows,setRows]=useState<Blocked[]>([]);
 const [offset,setOffset]=useState(0);
 const [revision,setRevision]=useState(0);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{if(!expanded)return;let active=true;setLoading(true);setError("");setRows([]);
 void (async()=>{try{const {data,error}=await createPartyPlayAuthClient().rpc("zagadaj_block_list",{p_limit:50,p_offset:offset});if(error)throw error;if(active)setRows((data??[]) as Blocked[]);}catch{if(active)setError("Nie udało się pobrać zablokowanych graczy.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[expanded,offset,revision]);
 async function unblock(id:string){if(busy||!window.confirm("Odblokować gracza? Znajomość nie zostanie przywrócona."))return;setBusy(true);setError("");try{await setBlock(id,false);setRows(old=>old.filter(r=>r.other_id!==id));setOffset(0);setRevision(v=>v+1);window.dispatchEvent(new Event("zagraj-friends-changed"));}catch{setError("Nie udało się odblokować gracza.");}finally{setBusy(false);}}
 return <details className="rounded-2xl bg-white/[.04] p-4" onToggle={e=>setExpanded(e.currentTarget.open)}><summary className="cursor-pointer text-sm font-bold">Zablokowani gracze</summary>{expanded&&<div className="mt-3 space-y-3"><p className="text-sm text-zinc-400">Odblokowanie nie przywraca znajomości.</p>{error&&<p role="alert">{error}</p>}{loading?<p>Ładowanie…</p>:!error&&!rows.length?<p>Brak zablokowanych graczy na tej stronie.</p>:rows.map(r=><div key={r.other_id} className="flex items-center justify-between gap-3 border-t border-white/10 py-3"><span className="min-w-0 break-words">{r.display_name}</span><button type="button" disabled={busy} onClick={()=>void unblock(r.other_id)} className="rounded-lg border border-white/20 px-3 py-2 text-sm">Odblokuj</button></div>)}<div className="flex justify-between"><button disabled={busy||loading||offset===0} onClick={()=>setOffset(v=>Math.max(0,v-50))}>Poprzednia</button><button disabled={busy||loading||rows.length<50} onClick={()=>setOffset(v=>v+50)}>Następna</button></div><button disabled={busy||loading} onClick={()=>setRevision(v=>v+1)} className="text-sm text-violet-300">Odśwież</button></div>}</details>;
}
