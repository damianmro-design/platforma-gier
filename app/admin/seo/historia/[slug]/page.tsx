"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Entry={revision:number;payload:Record<string,unknown>;created_at:string};
export default function History(){
 const {slug}=useParams<{slug:string}>();
 const [entries,setEntries]=useState<Entry[]>([]);
 const [revision,setRevision]=useState<number|null>(null);
 const [state,setState]=useState("loading");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [canEdit,setCanEdit]=useState(false);
 useEffect(()=>{let active=true;async function load(){try{
 const client=createPartyPlayAuthClient();
 const {data:access,error}=await client.rpc("zagraj_admin_my_access");
 if(error||!access?.authorized||(access.role!=="owner"&&!access.permissions?.includes("articles.read"))){if(active)setState("denied");return;}
 const [history,list]=await Promise.all([client.rpc("zagraj_articles_history",{p_slug:slug}),client.rpc("zagraj_articles_admin_list")]);
 if(history.error||list.error)throw Error("Unavailable");
 const article=(list.data??[]).find((a:{slug:string})=>a.slug===slug);
 if(!article)throw Error("Missing");
 if(active){setCanEdit(access.role==="owner"||access.permissions?.includes("articles.edit")===true);setEntries(history.data??[]);setRevision(article.revision);setState("ready");}
 }catch{if(active)setState("error");}}void load();return()=>{active=false;};},[slug]);
 async function restore(entry:Entry){
 if(busy||revision===null||!window.confirm("Przywrócić tę wersję jako szkic? Zastąpi ona aktualny szkic, ale nie zmieni publikacji."))return;
 setBusy(true);setMessage("");
 try{
 const {data,error}=await createPartyPlayAuthClient().rpc("zagraj_articles_save_draft",{p_slug:slug,p_expected_revision:revision,p_data:entry.payload});
 if(error)throw error;
 setRevision(data);setMessage("Przywrócono jako szkic. Wymaga ponownego zatwierdzenia.");
 }catch{setMessage("Nie udało się przywrócić wersji. Odśwież stronę przed ponowieniem.");}
 finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white"><div className="mx-auto max-w-4xl">
 <Link href="/admin/seo" className="text-violet-300">← Treści i SEO</Link><h1 className="mt-6 text-3xl font-black">Historia publikacji</h1>
 {state==="loading"&&<p role="status">Ładowanie…</p>}{state==="denied"&&<p role="alert">Brak uprawnień.</p>}{state==="error"&&<p role="alert">Nie udało się pobrać historii.</p>}
 {message&&<p role="status" className="mt-4">{message}</p>}
 {state==="ready"&&<div className="mt-6 space-y-4">{!entries.length&&<p>Brak wcześniejszych publikacji.</p>}{entries.map(e=><section key={e.revision} className="rounded-xl border border-white/10 p-4"><h2 className="font-bold">Wersja {e.revision} · {new Date(e.created_at).toLocaleString("pl-PL")}</h2><p>{String(e.payload.title??"")}</p><details className="my-3"><summary>Podgląd treści</summary><p className="mt-2 whitespace-pre-wrap break-words">{String(e.payload.body_markdown??"")}</p></details>{canEdit&&<button disabled={busy} onClick={()=>void restore(e)} className="rounded-lg bg-violet-600 px-4 py-2">Przywróć jako szkic</button>}</section>)}</div>}
 {canEdit&&<Link href={`/admin/seo/edytuj/${slug}`} className="mt-6 inline-block underline">Przejdź do edytora</Link>}
 </div></main>;
}
