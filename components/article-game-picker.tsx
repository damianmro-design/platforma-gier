"use client";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import type {CatalogGame} from "@/lib/zagraj-catalog-defaults";
export default function ArticleGamePicker({value,onChange}:{value:string[];onChange:(v:string[])=>void}){
 const [games,setGames]=useState<CatalogGame[]>([]);
 const [status,setStatus]=useState("loading");
 useEffect(()=>{let active=true;async function load(){try{
 const {data,error}=await createPartyPlayAuthClient().rpc("zagraj_catalog_public");
 if(error||!Array.isArray(data))throw Error("Catalog unavailable");
 if(active){setGames((data as CatalogGame[]).filter(g=>g.isVisible&&g.status!=="soon"));setStatus("ready");}
 }catch{if(active)setStatus("error");}}void load();return()=>{active=false;};},[]);
 return <section className="rounded-2xl border border-white/10 p-5 space-y-3">
 <h2 className="text-xl font-bold">Powiązane gry ({value.length})</h2>
 <p className="text-sm text-zinc-400">Wybierz gry pasujące do treści artykułu.</p>
 {status==="loading"&&<p role="status">Ładowanie katalogu…</p>}
 {status==="error"&&<p role="alert">Katalog niedostępny. Dotychczasowy wybór pozostaje bez zmian.</p>}
 {games.map(g=><label key={g.slug} className="flex items-center gap-3"><input type="checkbox" checked={value.includes(g.slug)} onChange={e=>onChange(e.target.checked?[...new Set([...value,g.slug])]:value.filter(s=>s!==g.slug))}/><span>{g.title}</span></label>)}
 {status==="ready"&&value.filter(s=>!games.some(g=>g.slug===s)).map(s=><label key={s} className="flex gap-3 text-amber-200"><input type="checkbox" checked onChange={()=>onChange(value.filter(v=>v!==s))}/>{s} (obecnie niedostępna)</label>)}
 </section>;
}
