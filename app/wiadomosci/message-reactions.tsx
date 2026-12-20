"use client";
import {useState} from "react";
import {setReaction,type ChatReaction} from "@/lib/zagadaj-client";
import {getReactionRewards} from "@/lib/zagraj-reaction-rewards";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function MessageReactions({id,identity,rows,level,onRefresh}:{id:number;identity:string;rows:ChatReaction[];level:number|null;onRefresh:()=>Promise<void>}){
 const [open,setOpen]=useState(false);
 const [locked,setLocked]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 function toggle(){setOpen(v=>!v);setError("");}
 async function choose(emoji:string){if(busy||level===null)return;setBusy(true);setError("");try{const {data}=await createPartyPlayAuthClient().auth.getUser();if(data.user?.id!==identity||data.user.is_anonymous)throw Error();await setReaction(id,rows.some(r=>r.user_id===identity&&r.emoji===emoji)?null:emoji);await onRefresh();setOpen(false);}catch{setError("Nie udało się zmienić reakcji.");}finally{setBusy(false);}}
 const rewards=getReactionRewards(level??1);
 return <div className="mt-2 space-y-2"><div className="flex flex-wrap gap-1">{Array.from(new Set(rows.map(r=>r.emoji))).map(e=><span key={e} className="rounded-full bg-black/25 px-2 py-1 text-xs">{e} {rows.filter(r=>r.emoji===e).length}</span>)}<button type="button" onClick={toggle} aria-expanded={open} className="rounded-full bg-black/25 px-2 py-1 text-xs">☺ Reakcje</button></div>{open&&<div className="rounded-xl bg-zinc-900 p-2 text-white">{level===null&&<p className="text-xs">Reakcje chwilowo niedostępne.</p>}{level!==null&&<><div className="grid grid-cols-4 gap-1">{rewards.filter(r=>locked||r.unlocked).map(r=><button type="button" key={r.emoji} disabled={busy||!r.unlocked} aria-label={r.label+(r.unlocked?"":", poziom "+r.unlockLevel)} aria-pressed={rows.some(x=>x.user_id===identity&&x.emoji===r.emoji)} onClick={()=>void choose(r.emoji)} className="rounded-lg bg-white/10 p-2 disabled:opacity-40"><span className="text-xl">{r.emoji}</span>{!r.unlocked&&<small className="block">🔒 {r.unlockLevel}</small>}</button>)}</div><button type="button" className="mt-2 text-xs underline" onClick={()=>setLocked(v=>!v)}>{locked?"Ukryj zablokowane":"Pokaż wszystkie"}</button></>}{error&&<p role="status" className="text-xs text-amber-200">{error}</p>}</div>}</div>;
}
