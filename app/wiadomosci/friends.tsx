"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {PartyPlayAvatar} from "@/components/partyplay-avatar";
import MessagePlayerButton from "./message-player-button";
type Relation="friend"|"incoming"|"outgoing";
type Contact={other_id:string;display_name:string;avatar:string|null;relationship:Relation};
export default function Friends(){
 const [tab,setTab]=useState<Relation>("friend");
 const [rows,setRows]=useState<Contact[]>([]);
 const [offset,setOffset]=useState(0);
 const [revision,setRevision]=useState(0);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{const refresh=()=>{setOffset(0);setRevision(v=>v+1);};window.addEventListener("zagraj-friends-changed",refresh);return()=>window.removeEventListener("zagraj-friends-changed",refresh);},[]);
 useEffect(()=>{let active=true;setLoading(true);setRows([]);setError("");
 void (async()=>{try{const {data,error}=await createPartyPlayAuthClient().rpc("zagraj_friend_list",{p_limit:50,p_offset:offset});if(error)throw error;if(active)setRows((data??[]) as Contact[]);}catch{if(active)setError("Nie udało się pobrać kontaktów.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[offset,revision]);
 async function action(id:string,kind:"accept"|"remove"){
 if(busy)return;setBusy(true);setError("");
 try{const {error}=await createPartyPlayAuthClient().rpc("zagraj_friend_action",{p_other:id,p_action:kind});if(error)throw error;setOffset(0);setRevision(v=>v+1);}catch{setError("Nie udało się zmienić znajomości.");}finally{setBusy(false);}
 }
 const visible=rows.filter(r=>r.relationship===tab);
 return <section className="space-y-3 rounded-2xl border border-white/10 p-4">
 <h2 className="text-xl font-bold">Znajomi</h2>
 <div className="flex flex-wrap gap-2">{([["friend","Znajomi"],["incoming","Otrzymane"],["outgoing","Wysłane"]] as const).map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)} className={"rounded-lg px-3 py-2 text-sm "+(tab===key?"bg-violet-700":"bg-white/10")}>{label}</button>)}</div>
 {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
 {loading?<p>Ładowanie…</p>:!visible.length?<p className="text-sm text-zinc-400">Brak kontaktów w tej sekcji na bieżącej stronie.</p>:visible.map(r=><div key={r.other_id} className="flex flex-wrap items-center gap-3 border-t border-white/10 py-3"><PartyPlayAvatar id={r.avatar??"avatar-01"} size={40}/><strong className="flex-1">{r.display_name}</strong>{r.relationship==="friend"&&<MessagePlayerButton playerId={r.other_id}/>} {r.relationship==="incoming"&&<button disabled={busy} onClick={()=>void action(r.other_id,"accept")} className="rounded-lg bg-violet-700 px-3 py-2">Akceptuj</button>}<button disabled={busy} onClick={()=>{if(r.relationship!=="friend"||window.confirm("Usunąć znajomego?"))void action(r.other_id,"remove");}} className="rounded-lg bg-white/10 px-3 py-2">{r.relationship==="friend"?"Usuń":r.relationship==="incoming"?"Odrzuć":"Anuluj"}</button></div>)}
 <div className="flex gap-3"><button disabled={loading||offset===0} onClick={()=>setOffset(v=>Math.max(0,v-50))}>Poprzednia</button><button disabled={loading||rows.length<50} onClick={()=>setOffset(v=>v+50)}>Następna</button></div>
 </section>;
}
