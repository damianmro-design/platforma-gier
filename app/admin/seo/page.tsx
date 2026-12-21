"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Article={slug:string;draft:Record<string,unknown>;draft_state:string;revision:number;updated_at:string};
const labels:Record<string,string>={draft:"Szkic",submitted:"Do zatwierdzenia",published:"Opublikowany"};
export default function SeoAdmin(){
 const [rights,setRights]=useState({owner:false,edit:false,submit:false});
 const [articles,setArticles]=useState<Article[]>([]);
 const [published,setPublished]=useState<string[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [reload,setReload]=useState(0);
 async function change(a:Article,action:"submit"|"publish"|"unpublish"){
 if(busy||state!=="ready")return;
 if(action!=="submit"&&!window.confirm(action==="publish"?"Opublikować tę wersję artykułu?":"Wycofać publiczną wersję artykułu?"))return;
 setBusy(true);setMessage("");
 try{
 const client=createPartyPlayAuthClient();
 const {error}=await client.rpc("zagraj_articles_"+action,{p_slug:a.slug,p_expected_revision:a.revision});
 if(error){setMessage(error.message.includes("OWNER_MFA_REQUIRED")?"Wymagane potwierdzenie dwuetapowe w ustawieniach bezpieczeństwa.":error.message.includes("ARTICLE_REVISION_CONFLICT")?"Konflikt wersji. Odśwież listę.":"Operacja nie powiodła się. Sprawdź dane artykułu.");return;}
 setMessage(action==="submit"?"Przekazano do zatwierdzenia.":action==="publish"?"Artykuł opublikowany.":"Artykuł wycofany.");
 setState("loading");setReload(v=>v+1);
 }catch{setMessage("Nie udało się potwierdzić operacji. Odśwież listę przed ponowieniem.");}
 finally{setBusy(false);}
 }
 const [state,setState]=useState<"loading"|"denied"|"ready"|"error">("loading");
 useEffect(()=>{
 let active=true;
 const client=createPartyPlayAuthClient();
 async function load(){
 try{
 const {data:{session}}=await client.auth.getSession();
 if(!session){if(active)setState("denied");return;}
 const {data:access,error:accessError}=await client.rpc("zagraj_admin_my_access");
 if(accessError||!access?.authorized||(access.role!=="owner"&&!access.permissions?.includes("articles.read"))){if(active)setState("denied");return;}
 const {data,error}=await client.rpc("zagraj_articles_admin_list");
 if(error)throw error;
 const publicRows=await client.from("zagraj_seo_published").select("slug");
 if(publicRows.error)throw publicRows.error;
 if(active){setRights({owner:access.role==="owner",edit:access.role==="owner"||access.permissions?.includes("articles.edit")===true,submit:access.role==="owner"||access.permissions?.includes("articles.submit")===true});setArticles((data??[]) as Article[]);setPublished((publicRows.data??[]).map(r=>r.slug));setState("ready");}
 }catch{if(active)setState("error");}
 }
 void load();return()=>{active=false;};
 },[reload]);
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white">
 <div className="mx-auto max-w-6xl">
 <Link href="/admin" className="text-violet-300">← Panel administratora</Link>
 <h1 className="mt-6 text-4xl font-black">Treści i SEO</h1>
 {state==="loading"&&<p role="status" className="mt-6">Sprawdzam dostęp…</p>}
 {state==="denied"&&<p role="alert" className="mt-6">Brak wymaganych uprawnień redakcyjnych. <Link className="underline" href="/login?next=%2Fadmin%2Fseo">Zaloguj się</Link></p>}
 {state==="error"&&<p role="alert" className="mt-6">Nie udało się pobrać artykułów. Odśwież stronę.</p>}
 {message&&<p role="status" className="mt-4">{message} <Link href="/admin/bezpieczenstwo" className="underline">Bezpieczeństwo konta</Link></p>}
 {state==="ready"&&<>
 <nav className="mt-5 flex flex-wrap gap-3"><Link className="rounded-lg border px-3 py-2" href="/admin/seo/kolejka">Kolejka publikacji</Link><Link className="rounded-lg border px-3 py-2" href="/admin/seo/ustawienia">Ustawienia automatyzacji</Link>{rights.edit&&<Link className="rounded-lg border px-3 py-2" href="/admin/seo/import">Import artykułu</Link>}</nav>
 <div className="mt-8 grid gap-3 sm:grid-cols-3">{Object.entries(labels).map(([key,label])=><div key={key} className="rounded-2xl border border-white/10 p-5"><p>{label}</p><strong className="mt-2 block text-3xl">{articles.filter(a=>a.draft_state===key).length}</strong></div>)}</div>
 <section className="mt-8"><h2 className="text-2xl font-bold">Artykuły</h2>{rights.edit&&<Link href="/admin/seo/nowy" className="mt-3 inline-block rounded-xl bg-violet-600 px-4 py-2">Nowy artykuł</Link>}
 {!articles.length&&<p className="mt-4 text-zinc-400">Nie ma jeszcze artykułów.</p>}
 <div className="mt-4 space-y-3">{articles.map(a=><div key={a.slug} className="rounded-xl border border-white/10 p-4"><h3 className="font-bold">{typeof a.draft.title==="string"?a.draft.title:a.slug}</h3><p className="text-sm text-zinc-400">{labels[a.draft_state]??a.draft_state} · wersja {a.revision} · {new Date(a.updated_at).toLocaleString("pl-PL")}</p><p className="text-xs text-zinc-400">{published.includes(a.slug)?"Wersja publiczna dostępna":"Brak wersji publicznej"}</p>
 <div className="mt-3 flex flex-wrap gap-3 text-sm">
 {rights.edit&&<Link className="underline" href={`/admin/seo/edytuj/${a.slug}`}>Edytuj</Link>}
 <Link className="underline" href={`/admin/seo/historia/${a.slug}`}>Historia publikacji</Link>
 {rights.submit&&a.draft_state==="draft"&&<button disabled={busy} onClick={()=>void change(a,"submit")} className="rounded-lg bg-violet-600 px-3 py-2">Do zatwierdzenia</button>}
 {rights.owner&&a.draft_state==="submitted"&&<button disabled={busy} onClick={()=>void change(a,"publish")} className="rounded-lg bg-emerald-700 px-3 py-2">Zatwierdź i opublikuj</button>}
 {published.includes(a.slug)&&<><Link className="underline" href={`/inspiracje/artykul/${a.slug}`}>Zobacz publikację</Link>{rights.owner&&<button disabled={busy} onClick={()=>void change(a,"unpublish")} className="rounded-lg border border-red-400 px-3 py-2">Wycofaj</button>}</>}
 </div></div>)}</div>
 </section></>}
 </div></main>;
}
