"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Activity from "./activity";
import { getInbox, searchPlayers, openChat, setPrivacy, type InboxItem, type ChatPlayer } from "@/lib/zagadaj-client";

export default function Inbox() {
 const [items,setItems]=useState<InboxItem[]>([]);
 const [players,setPlayers]=useState<ChatPlayer[]>([]);
 const [query,setQuery]=useState("");
 useEffect(()=>{setQuery((new URLSearchParams(window.location.search).get("q")??"").slice(0,80));},[]);
 const [unread,setUnread]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [more,setMore]=useState(false);
 const [offset,setOffset]=useState(0);
 useEffect(()=>{
  let active=true;
  getInbox(offset).then(rows=>{if(active){setItems(rows);setMore(rows.length===30);setError("");}}).catch(()=>{if(active)setError("Nie udało się pobrać rozmów.");}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[offset]);
 useEffect(()=>{
  let active=true;
  if(query.trim().length<3){setPlayers([]);return;}
  const timer=setTimeout(()=>{searchPlayers(query).then(rows=>{if(active)setPlayers(rows);}).catch(()=>{if(active){setPlayers([]);setError("Nie udało się wyszukać graczy.");}});},400);
  return()=>{active=false;clearTimeout(timer);};
 },[query]);
 async function start(id:string){
  setBusy(true);setError("");
  try{const chat=await openChat(id);window.location.assign("/wiadomosci/"+encodeURIComponent(chat));}
  catch{setError("Nie można rozpocząć tej rozmowy.");}finally{setBusy(false);}
 }
 async function privacy(mode:"everyone"|"none"){
  setBusy(true);setError("");
  try{await setPrivacy(mode);setError(mode==="everyone"?"Przyjmowanie wiadomości włączone.":"Przyjmowanie wiadomości wyłączone.");}
  catch{setError("Nie udało się zapisać ustawienia.");}finally{setBusy(false);}
 }
 const visible=items.filter(x=>!unread||x.unread_count>0);
 return <section className="space-y-5">
  <Activity />
  <details className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer font-bold">Prywatność</summary><p className="my-3 text-sm text-zinc-300">Domyślnie przyjmowanie wiadomości jest wyłączone. Możesz zmienić to ustawienie.</p><div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>void privacy("everyone")} className="rounded-lg bg-violet-700 px-3 py-2">Włącz kontakt</button><button disabled={busy} onClick={()=>void privacy("none")} className="rounded-lg border border-white/20 px-3 py-2">Wyłącz kontakt</button></div></details>
  <label className="block text-sm font-bold">Znajdź gracza<input value={query} onChange={e=>{setQuery(e.target.value);setPlayers([]);}} maxLength={80} placeholder="Wpisz co najmniej 3 znaki" className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 p-3 font-normal"/></label>
  {query.trim().length>=3&&<ul className="space-y-2">{players.map(p=><li key={p.user_id}><button disabled={busy} onClick={()=>void start(p.user_id)} className="w-full rounded-xl border border-white/10 p-3 text-left hover:bg-white/5">{p.display_name} <span className="float-right text-violet-300">Napisz</span></button></li>)}</ul>}
  <div className="flex flex-wrap gap-2">{[false,true].map(v=><button key={String(v)} aria-pressed={unread===v} onClick={()=>setUnread(v)} className={"rounded-full px-4 py-2 text-sm "+(unread===v?"bg-violet-700":"bg-zinc-800")}>{v?"Nieprzeczytane":"Wszystkie"}</button>)}</div>
  {error&&<p role="status" className="text-sm text-amber-200">{error}</p>}
  {loading?<p>Ładowanie rozmów…</p>:visible.length===0?<p className="text-zinc-400">Brak rozmów na tej stronie.</p>:<ul className="divide-y divide-white/10">{visible.map(item=><li key={item.conversation_id}><Link href={"/wiadomosci/"+encodeURIComponent(item.conversation_id)} className="flex items-center gap-3 py-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-900 font-bold">{item.display_name.slice(0,1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate font-bold">{item.display_name}</span><span className="block truncate text-sm text-zinc-400">{item.last_body??"Rozpocznij rozmowę"}</span></span>{item.unread_count>0&&<span className="rounded-full bg-violet-700 px-2 py-1 text-xs">{item.unread_count}</span>}</Link></li>)}</ul>}
  <div className="flex justify-between"><button disabled={offset===0||loading} onClick={()=>{setLoading(true);setOffset(x=>Math.max(0,x-30));}}>Poprzednia</button><button disabled={!more||loading} onClick={()=>{setLoading(true);setOffset(x=>x+30);}}>Następna</button></div>
 </section>;
}
