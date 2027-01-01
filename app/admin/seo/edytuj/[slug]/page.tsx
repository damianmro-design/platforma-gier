"use client";
import Link from "next/link";
import ArticleGamePicker from "@/components/article-game-picker";
import ArticleSeoPreview from "@/components/article-seo-preview";
import {useParams} from "next/navigation";
import {useEffect,useState,type FormEvent} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Category={slug:string;name:string};
const initial={slug:"",title:"",description:"",seo_title:"",category_slug:"",body_markdown:""};
export default function EditArticle(){
 const {slug}=useParams<{slug:string}>();
 const [revision,setRevision]=useState(0);
 const [original,setOriginal]=useState<Record<string,unknown>>({});
 const [form,setForm]=useState(initial);
 const [gameSlugs,setGameSlugs]=useState<string[]>([]);
 const [categories,setCategories]=useState<Category[]>([]);
 const [state,setState]=useState<"loading"|"ready"|"denied"|"error">("loading");
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");
 const [saved,setSaved]=useState(false);
 useEffect(()=>{
 let active=true;
 const client=createPartyPlayAuthClient();
 async function load(){
 try{
 const {data:access,error}=await client.rpc("zagraj_admin_my_access");
 if(error||!access?.authorized||(access.role!=="owner"&&!access.permissions?.includes("articles.edit"))){if(active)setState("denied");return;}
 const result=await client.from("zagraj_seo_categories").select("slug,name").order("name");
 if(result.error)throw result.error;
 const list=await client.rpc("zagraj_articles_admin_list");
 if(list.error)throw list.error;
 const article=(list.data??[]).find((a:{slug:string})=>a.slug===slug);
 if(!article)throw new Error("Missing article");
 if(active){setCategories(result.data??[]);setOriginal(article.draft);setGameSlugs(Array.isArray(article.draft.game_slugs)?article.draft.game_slugs.filter((v:unknown):v is string=>typeof v==="string"):[]);setRevision(article.revision);setForm({...initial,...Object.fromEntries(Object.keys(initial).filter(k=>k!=="slug").map(k=>[k,typeof article.draft[k]==="string"?article.draft[k]:""])),slug});setState("ready");}
 }catch{if(active)setState("error");}
 }
 void load();return()=>{active=false;};
 },[slug]);
 async function save(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(saving||saved||state!=="ready")return;
 setSaving(true);setMessage("");
 try{
 const {slug,...draft}=form;
 const {error}=await createPartyPlayAuthClient().rpc("zagraj_articles_save_draft",{p_slug:slug,p_expected_revision:revision,p_data:{...original,...draft,game_slugs:gameSlugs}});
 if(error)throw error;
 setSaved(true);setMessage("Zmiany zapisane jako szkic. Dotychczasowa publikacja pozostaje bez zmian.");
 }catch{setMessage("Nie udało się zapisać zmian. Możliwy konflikt wersji. Przed odświeżeniem skopiuj treść.");}
 finally{setSaving(false);}
 }
 const field="mt-2 w-full rounded-xl border border-white/15 bg-[#101324] p-3 text-white";
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white"><div className="mx-auto max-w-3xl">
 <Link href="/admin/seo" className="text-violet-300">← Treści i SEO</Link><h1 className="mt-6 text-4xl font-black">Edytuj artykuł</h1>
 {state==="loading"&&<p role="status">Sprawdzam dostęp…</p>}
 {state==="denied"&&<p role="alert">Brak wymaganych uprawnień redakcyjnych.</p>}
 {state==="error"&&<p role="alert">Nie udało się pobrać artykułu lub kategorii.</p>}
 {state==="ready"&&<form onSubmit={save} className="mt-8 space-y-5">
 <fieldset disabled={saving||saved} className="space-y-5">
 <label className="block">Tytuł artykułu<input className={field} required maxLength={180} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></label>
 <label className="block">Adres URL (slug)<input className={field} readOnly required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} value={form.slug} onChange={e=>setForm(f=>({...f,slug:e.target.value}))}/><span className="text-xs text-zinc-400">/inspiracje/artykul/{form.slug}</span></label>
 <label className="block">Kategoria<select className={field} required value={form.category_slug} onChange={e=>setForm(f=>({...f,category_slug:e.target.value}))}><option value="">Wybierz kategorię</option>{categories.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
 <label className="block">Tytuł SEO ({form.seo_title.length}/70)<input className={field} required maxLength={70} value={form.seo_title} onChange={e=>setForm(f=>({...f,seo_title:e.target.value}))}/></label>
 <label className="block">Opis ({form.description.length}/180)<textarea className={field} required maxLength={180} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></label>
 <label className="block">Treść artykułu (## nagłówek, ### podnagłówek, obrazek: ![opis](/artykuly/plik.webp &quot;podpis&quot;))<textarea className={field} rows={18} required maxLength={100000} value={form.body_markdown} onChange={e=>setForm(f=>({...f,body_markdown:e.target.value}))}/></label>
 <ArticleGamePicker value={gameSlugs} onChange={setGameSlugs}/>
 <ArticleSeoPreview {...form}/>
 <button type="submit" className="rounded-xl bg-violet-600 px-6 py-3 font-bold">{saving?"Zapisuję…":"Zapisz szkic"}</button>
 </fieldset></form>}
 {message&&<p role="status" className="mt-5">{message}</p>}
 {saved&&<Link className="mt-4 inline-block underline" href="/admin/seo">Wróć do listy artykułów</Link>}
 </div></main>;
}
