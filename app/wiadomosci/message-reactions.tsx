"use client";
import {useState} from "react";
import {setReaction,type ChatReaction} from "@/lib/zagadaj-client";
import {getReactionRewards} from "@/lib/zagraj-reaction-rewards";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function MessageReactions({id,identity,rows,level,onRefresh,mine=false}:{id:number;identity:string;rows:ChatReaction[];level:number|null;onRefresh:()=>Promise<void>;mine?:boolean}){
 const [open,setOpen]=useState(false);
 const [locked,setLocked]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 function toggle(){setOpen(v=>!v);setError("");}
 async function choose(emoji:string){if(busy||level===null)return;setBusy(true);setError("");try{const {data}=await createPartyPlayAuthClient().auth.getUser();if(data.user?.id!==identity||data.user.is_anonymous)throw Error();await setReaction(id,rows.some(r=>r.user_id===identity&&r.emoji===emoji)?null:emoji);await onRefresh();setOpen(false);}catch{setError("Nie udało się zmienić reakcji.");}finally{setBusy(false);}}
 const rewards=getReactionRewards(level??1);
 const counts=Array.from(new Set(rows.map(r=>r.emoji)));
 return <div className={"relative z-10 -mt-1.5 flex flex-col "+(mine?"items-end pr-1":"items-start pl-1")}><div className="flex items-center gap-1">{counts.map(e=><button type="button" key={e} onClick={()=>void choose(e)} disabled={busy||level===null} aria-pressed={rows.some(r=>r.user_id===identity&&r.emoji===e)} className="rounded-full border border-zinc-900 bg-zinc-700 px-1.5 py-0.5 text-xs shadow">{e}{rows.filter(r=>r.emoji===e).length>1?" "+rows.filter(r=>r.emoji===e).length:""}</button>)}<button type="button" onClick={toggle} aria-expanded={open} aria-label="Dodaj reakcję" title="Reakcja" className={"grid h-6 w-6 place-items-center rounded-full text-xs text-zinc-400 transition hover:bg-white/10 hover:text-white "+(open||counts.length?"opacity-100":"opacity-60 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100")}>☺</button></div>{open&&<div className={"absolute top-7 z-30 w-60 rounded-2xl border border-white/10 bg-zinc-800 p-2 text-white shadow-2xl "+(mine?"right-0":"left-0")}>{level===null&&<p className="p-2 text-xs">Reakcje chwilowo niedostępne.</p>}{level!==null&&<><div className="grid grid-cols-6 gap-1">{rewards.filter(r=>locked||r.unlocked).map(r=><button type="button" key={r.emoji} title={r.label+(r.unlocked?"":" · od poziomu "+r.unlockLevel)} disabled={busy||!r.unlocked} aria-label={r.label+(r.unlocked?"":", poziom "+r.unlockLevel)} aria-pressed={rows.some(x=>x.user_id===identity&&x.emoji===r.emoji)} onClick={()=>void choose(r.emoji)} className="grid aspect-square place-items-center rounded-xl text-xl hover:bg-white/10 disabled:opacity-30 aria-pressed:bg-violet-500/30">{r.emoji}</button>)}</div><button type="button" className="mt-1 w-full rounded-lg py-1 text-xs text-zinc-400 hover:bg-white/5" onClick={()=>setLocked(v=>!v)}>{locked?"Ukryj zablokowane":"Pokaż reakcje do odblokowania"}</button></>}{error&&<p role="status" className="text-xs text-amber-200">{error}</p>}</div>}</div>;
}
