"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import FramedAvatar from "@/components/framed-avatar";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import Activity from "./activity";
import BlockedPlayers from "./blocked";
import PlayerPreview from "./player-preview";
import { getInbox, searchPlayers, type InboxItem, type ChatPlayer } from "@/lib/zagadaj-client";

export default function Inbox() {
 const [items,setItems]=useState<InboxItem[]>([]);
 const [players,setPlayers]=useState<ChatPlayer[]>([]);
 const [query,setQuery]=useState("");
 useEffect(()=>{setQuery((new URLSearchParams(window.location.search).get("q")??"").slice(0,80));},[]);
 const [unread,setUnread]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [mode,setMode]=useState<"everyone"|"friends"|"none"|null>(null);
 const [privacyFeedback,setPrivacyFeedback]=useState("");
 const [discovery,setDiscovery]=useState<boolean|null>(null);
 async function changeDiscovery(next:boolean){if(busy||discovery===null)return;setBusy(true);setPrivacyFeedback("");try{const {error}=await createPartyPlayAuthClient().rpc("zagraj_set_friend_discovery",{p_allow:next});if(error)throw error;setDiscovery(next);setPrivacyFeedback("Ustawienie zaproszeń zapisane.");}catch{setPrivacyFeedback("Nie udało się zapisać ustawienia zaproszeń.");}finally{setBusy(false);}}
 useEffect(()=>{let active=true;void (async()=>{try{const client=createPartyPlayAuthClient();const {data:user}=await client.auth.getUser();if(!user.user)throw Error();const {data,error}=await client.from("zagadaj_settings").select("contact_mode,allow_friend_requests").eq("user_id",user.user.id).maybeSingle();if(error)throw error;const value=data?.contact_mode??"none";if(active){setMode(value==="everyone"||value==="friends"?value:"none");setDiscovery(data?.allow_friend_requests===true);}}catch{if(active)setPrivacyFeedback("Nie udało się odczytać ustawień.");}})();return()=>{active=false;};},[]);
 const [more,setMore]=useState(false);
 const [offset,setOffset]=useState(0);
 useEffect(()=>{
  let active=true;
  let pending=false;
  async function refresh(initial=false){
    if(!active||pending||(!initial&&document.visibilityState!=="visible"))return;
    pending=true;
    try{
      const rows=await getInbox(offset);
      if(active){setItems(rows);setMore(rows.length===30);setError("");}
    }catch{if(active&&initial){setItems([]);setMore(false);setError("Nie udało się pobrać rozmów.");}}
    finally{pending=false;if(active&&initial)setLoading(false);}
  }
  void refresh(true);
  const onFocus=()=>{if(offset===0)void refresh();};
  const timer=offset===0?window.setInterval(onFocus,15000):undefined;
  window.addEventListener("focus",onFocus);
  document.addEventListener("visibilitychange",onFocus);
  return()=>{active=false;if(timer!==undefined)window.clearInterval(timer);window.removeEventListener("focus",onFocus);document.removeEventListener("visibilitychange",onFocus);};
 },[offset]);
 useEffect(()=>{
  let active=true;
  if(query.trim().length<3){setPlayers([]);return;}
  const timer=setTimeout(()=>{searchPlayers(query).then(rows=>{if(active)setPlayers(rows);}).catch(()=>{if(active){setPlayers([]);setError("Nie udało się wyszukać graczy.");}});},400);
  return()=>{active=false;clearTimeout(timer);};
 },[query]);
 async function privacy(next:"everyone"|"friends"|"none"){
  if(busy||mode===null)return;
  setBusy(true);setPrivacyFeedback("");
  try{const {error}=await createPartyPlayAuthClient().rpc("zagadaj_set_privacy",{p_mode:next});if(error)throw error;setMode(next);setPrivacyFeedback("Ustawienie zapisane.");}
  catch{setPrivacyFeedback("Nie udało się zapisać ustawienia.");}finally{setBusy(false);}
 }
 const visible=items.filter(x=>!unread||x.unread_count>0);
 return <section className="space-y-5">
  <Activity />
  <BlockedPlayers />
  {mode==="none"&&<p role="note" className="rounded-xl border border-violet-300/25 bg-violet-400/10 p-4 text-sm text-violet-100">Nikt nie może teraz zacząć z Tobą rozmowy. Jeśli chcesz, żeby znajomi mogli do Ciebie napisać, w sekcji „Prywatność” wybierz „Wszyscy gracze” albo „Tylko znajomi”. Na wiadomości w rozmowach, które sam zaczniesz, zawsze dostaniesz odpowiedź.</p>}
  <details className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer font-bold">Prywatność</summary><fieldset disabled={busy||mode===null} className="my-3 space-y-3"><legend className="mb-2 text-sm">Kto może wysyłać Ci wiadomości?</legend>{([["everyone","Wszyscy gracze"],["friends","Tylko znajomi"],["none","Nikt"]] as const).map(([value,label])=><label key={value} className="flex items-center gap-2"><input type="radio" name="contact-mode" checked={mode===value} onChange={()=>void privacy(value)}/>{label}</label>)}</fieldset><label className="flex items-start gap-3 border-t border-white/10 py-3"><input type="checkbox" checked={discovery===true} disabled={busy||discovery===null} onChange={e=>void changeDiscovery(e.target.checked)}/><span><strong className="block text-sm">Zezwalaj na zaproszenia do znajomych</strong><span className="text-xs text-zinc-400">Inni gracze mogą znaleźć Twój profil w komunikatorze i wysłać zaproszenie niezależnie od ustawień wiadomości.</span></span></label>{privacyFeedback&&<p role="status" className="text-sm text-zinc-300">{privacyFeedback}</p>}</details>
  <label className="block text-sm font-bold">Znajdź gracza<input value={query} onChange={e=>{setQuery(e.target.value);setPlayers([]);}} maxLength={80} placeholder="Wpisz co najmniej 3 znaki" className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 p-3 font-normal"/></label>
  {query.trim().length>=3&&<ul className="space-y-2">{players.map(p=><li key={p.user_id}><PlayerPreview player={p}/></li>)}</ul>}
  <div className="flex flex-wrap gap-2">{[false,true].map(v=><button key={String(v)} aria-pressed={unread===v} onClick={()=>setUnread(v)} className={"rounded-full px-4 py-2 text-sm "+(unread===v?"bg-violet-700":"bg-zinc-800")}>{v?"Nieprzeczytane":"Wszystkie"}</button>)}</div>
  {error&&<p role="status" className="text-sm text-amber-200">{error}</p>}
  {loading?<p>Ładowanie rozmów…</p>:visible.length===0?<p className="text-zinc-400">Brak rozmów na tej stronie.</p>:<ul className="divide-y divide-white/10">{visible.map(item=><li key={item.conversation_id}><Link href={"/wiadomosci/"+encodeURIComponent(item.conversation_id)} className="flex items-center gap-3 py-4"><FramedAvatar id={item.avatar??"avatar-01"} size={36} frameId={item.frame_id} verifiedLevel={15}/><span className="min-w-0 flex-1"><span className="block truncate font-bold">{item.display_name}</span><span className="block truncate text-sm text-zinc-400">{item.last_body??"Rozpocznij rozmowę"}</span></span>{item.unread_count>0&&<span className="rounded-full bg-violet-700 px-2 py-1 text-xs">{item.unread_count}</span>}</Link></li>)}</ul>}
  <div className="flex justify-between"><button disabled={offset===0||loading} onClick={()=>{setLoading(true);setOffset(x=>Math.max(0,x-30));}}>Poprzednia</button><button disabled={!more||loading} onClick={()=>{setLoading(true);setOffset(x=>x+30);}}>Następna</button></div>
 </section>;
}
