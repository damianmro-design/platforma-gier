"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {getReactionRewards} from "@/lib/zagraj-reaction-rewards";
type RewardEvent={unlock_level:number;created_at:string;read_at:string|null};
export default function RewardNotifications({user,only,revision}:{user:string;only:boolean;revision:number}){
 const [rows,setRows]=useState<RewardEvent[]>([]);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{let active=true,pending=false;const load=async()=>{if(pending||document.visibilityState!=="visible")return;pending=true;try{const client=createPartyPlayAuthClient();const {data:auth}=await client.auth.getUser();if(!active||auth.user?.id!==user||auth.user.is_anonymous)return;const {data,error}=await client.from("zagraj_reward_unlock_events").select("unlock_level,created_at,read_at").eq("user_id",user).order("unlock_level",{ascending:false});if(error)throw error;if(active){setRows((data??[]) as RewardEvent[]);setError("");}}catch{if(active)setError("Historia nagród chwilowo niedostępna.");}finally{pending=false;}};void load();const timer=setInterval(()=>void load(),30000);const focus=()=>void load();document.addEventListener("visibilitychange",focus);return()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",focus);};},[user,revision,refresh]);
 async function read(level:number){if(busy)return;setBusy(true);try{const client=createPartyPlayAuthClient();const {data}=await client.auth.getUser();if(data.user?.id!==user||data.user.is_anonymous)throw Error();const {error}=await client.rpc("zagraj_read_reward_unlock",{p_level:level});if(error)throw error;setRows(old=>old.map(r=>r.unlock_level===level?{...r,read_at:r.read_at??new Date().toISOString()}:r));setRefresh(v=>v+1);window.dispatchEvent(new Event("zagraj-notifications-changed"));}catch{setError("Nie udało się oznaczyć nagrody jako przeczytanej.");}finally{setBusy(false);}}
 return <section className="space-y-2" aria-label="Nagrody"><h2 className="font-bold">Nagrody i awanse</h2>{error&&<p role="status" className="text-xs text-zinc-400">{error}</p>}{rows.filter(r=>!only||!r.read_at).map(r=><article key={r.unlock_level} className={"rounded-xl border border-white/10 p-4 "+(!r.read_at?"bg-violet-950":"bg-zinc-900")}><h3 className="font-bold">Osiągnięto poziom {r.unlock_level}!</h3>{getReactionRewards(r.unlock_level).filter(x=>x.unlockLevel===r.unlock_level).map(x=><p key={x.emoji}>{x.emoji} Odblokowano reakcję: {x.label}</p>)}<time className="text-xs text-zinc-400">{new Date(r.created_at).toLocaleString("pl-PL")}</time><div className="mt-2 flex gap-3">{process.env.NEXT_PUBLIC_ZAGADAJ_DEMO!=="1"&&<Link href="/profil">Moja kolekcja</Link>}{!r.read_at&&<button disabled={busy} onClick={()=>void read(r.unlock_level)}>Oznacz jako przeczytane</button>}</div></article>)}</section>;
}
