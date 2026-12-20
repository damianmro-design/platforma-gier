"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Article={slug:string;draft:Record<string,unknown>;draft_state:string;revision:number;updated_at:string};
const labels:Record<string,string>={draft:"Szkic",submitted:"Do zatwierdzenia",published:"Opublikowany"};
export default function SeoAdmin(){
 const [articles,setArticles]=useState<Article[]>([]);
 const [state,setState]=useState<"loading"|"denied"|"ready"|"error">("loading");
 useEffect(()=>{
 let active=true;
 const client=createPartyPlayAuthClient();
 async function load(){
 try{
 const {data:{session}}=await client.auth.getSession();
 if(!session){if(active)setState("denied");return;}
 const {data:access,error:accessError}=await client.rpc("zagraj_admin_my_access");
 if(accessError||!access?.authorized||access.role!=="owner"){if(active)setState("denied");return;}
 const {data,error}=await client.rpc("zagraj_articles_admin_list");
 if(error)throw error;
 if(active){setArticles((data??[]) as Article[]);setState("ready");}
 }catch{if(active)setState("error");}
 }
 void load();return()=>{active=false;};
 },[]);
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white">
 <div className="mx-auto max-w-6xl">
 <Link href="/admin" className="text-violet-300">← Panel administratora</Link>
 <h1 className="mt-6 text-4xl font-black">Treści i SEO</h1>
 {state==="loading"&&<p role="status" className="mt-6">Sprawdzam dostęp…</p>}
 {state==="denied"&&<p role="alert" className="mt-6">Dostęp wyłącznie dla właściciela. <Link className="underline" href="/login?next=%2Fadmin%2Fseo">Zaloguj się</Link></p>}
 {state==="error"&&<p role="alert" className="mt-6">Nie udało się pobrać artykułów. Odśwież stronę.</p>}
 {state==="ready"&&<>
 <div className="mt-8 grid gap-3 sm:grid-cols-3">{Object.entries(labels).map(([key,label])=><div key={key} className="rounded-2xl border border-white/10 p-5"><p>{label}</p><strong className="mt-2 block text-3xl">{articles.filter(a=>a.draft_state===key).length}</strong></div>)}</div>
 <section className="mt-8"><h2 className="text-2xl font-bold">Artykuły</h2>
 {!articles.length&&<p className="mt-4 text-zinc-400">Nie ma jeszcze artykułów.</p>}
 <div className="mt-4 space-y-3">{articles.map(a=><div key={a.slug} className="rounded-xl border border-white/10 p-4"><h3 className="font-bold">{typeof a.draft.title==="string"?a.draft.title:a.slug}</h3><p className="text-sm text-zinc-400">{labels[a.draft_state]??a.draft_state} · wersja {a.revision} · {new Date(a.updated_at).toLocaleString("pl-PL")}</p></div>)}</div>
 </section></>}
 </div></main>;
}
