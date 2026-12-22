"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {getReactionRewards} from "@/lib/zagraj-reaction-rewards";
export default function LevelCelebration({previousLevel,verifiedLevel,onClose}:{previousLevel:number;verifiedLevel:number;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [animate,setAnimate]=useState(false);
 const valid=Number.isInteger(previousLevel)&&Number.isInteger(verifiedLevel)&&previousLevel>=1&&verifiedLevel<=15&&verifiedLevel>previousLevel;
 const rewards=getReactionRewards(verifiedLevel).filter(r=>r.unlockLevel>previousLevel&&r.unlockLevel<=verifiedLevel);
 useEffect(()=>{const el=dialog.current;if(!valid||!el)return;el.showModal();const frame=requestAnimationFrame(()=>setAnimate(true));return()=>{cancelAnimationFrame(frame);if(el.open)el.close();};},[valid]);
 if(!valid)return null;
 return <dialog ref={dialog} aria-labelledby="level-celebration-title" onCancel={e=>{e.preventDefault();onClose();}} className="m-auto w-[min(92vw,28rem)] rounded-3xl border border-violet-400/40 bg-zinc-950 p-6 text-center text-white backdrop:bg-black/75">
 <p className="text-sm font-black tracking-widest text-amber-300">NOWY POZIOM!</p>
 <h2 id="level-celebration-title" className="mt-3 text-5xl font-black text-violet-300">{previousLevel} → {verifiedLevel}</h2>
 <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10" aria-hidden="true"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 motion-safe:transition-all motion-safe:duration-700" style={{width:animate?"100%":"0%"}}/></div>
 <h3 className="mt-5 font-bold">Odblokowane reakcje</h3>
 <ul className="mt-3 grid grid-cols-2 gap-2">{rewards.map(r=><li key={r.emoji} className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3"><span className="block text-3xl">{r.emoji}</span><span className="text-sm font-bold">{r.label}</span></li>)}</ul>
 <button autoFocus type="button" onClick={onClose} className="mt-5 w-full rounded-xl bg-violet-700 p-3 font-bold">Super! Kontynuuj</button>
 <Link href="/profil" className="mt-3 block text-sm text-violet-300">Moja kolekcja</Link>
 </dialog>;
}
