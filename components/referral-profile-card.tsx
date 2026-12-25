"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Summary={enabled:boolean;keys:number;counts:{rewarded:number};games:{owned:boolean}[]};
export default function ReferralProfileCard(){
 const [summary,setSummary]=useState<Summary|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const {data}=await createPartyPlayAuthClient().auth.getSession();
    if(!data.session||controller.signal.aborted)return;
    const response=await fetch("/api/account/referrals",{cache:"no-store",signal:controller.signal,headers:{Authorization:"Bearer "+data.session.access_token}});
    if(!response.ok)return;
    const value=await response.json();
    if(!controller.signal.aborted&&value.enabled===true&&Array.isArray(value.games))setSummary(value);
   }catch{}
  }
  void load();return()=>controller.abort();
 },[]);
 if(!summary)return null;
 return <section className="mt-5 rounded-3xl border border-violet-300/25 bg-violet-300/[.07] p-5">
 <h2 className="text-xl font-black">Zaproś znajomych!</h2>
 <p className="mt-2 text-sm text-zinc-300">Polecaj zaGRAj i zdobywaj nagrody.</p>
 <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
 <div><strong className="block text-xl">{summary.keys}</strong>Klucze</div>
 <div><strong className="block text-xl">{summary.counts.rewarded}</strong>Polecenia</div>
 <div><strong className="block text-xl">{summary.games.filter(g=>g.owned).length}/{summary.games.length}</strong>Gry</div>
 </div>
 <Link href="/profil/polecenia" className="mt-4 block rounded-xl bg-violet-600 p-3 text-center text-sm font-black text-white">Twój link i nagrody →</Link>
 </section>;
}
