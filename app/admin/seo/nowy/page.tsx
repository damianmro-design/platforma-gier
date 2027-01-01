"use client";
import Link from "next/link";
import ArticleGamePicker from "@/components/article-game-picker";
import ArticleSeoPreview from "@/components/article-seo-preview";
import {useEffect,useState,type FormEvent} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Category={slug:string;name:string};
const initial={slug:"",title:"",description:"",seo_title:"",category_slug:"",body_markdown:""};
export default function NewArticle(){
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
 if(active){setCategories(result.data??[]);setState("ready");}
 }catch{if(active)setState("error");}
 }
 void load();return()=>{active=false;};
 },[]);
 async function save(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(saving||saved||state!=="ready")return;
 setSaving(true);setMessage("");
 try{
 const {slug,...draft}=form;
 const {error}=await createPartyPlayAuthClient().rpc("zagraj_articles_save_draft",{p_slug:slug,p_expected_revision:0,p_data:{...draft,game_slugs:gameSlugs}});
 if(error)throw error;
 setSaved(true);setMessage("Szkic zapisany. Nie jest jeszcze publiczny.");
 }catch{setMessage("Nie udało się zapisać szkicu. Sprawdź adres artykułu i spróbuj ponownie.");}
 finally{setSaving(false);}
 }
 const field="mt-2 w-full rounded-xl border border-white/15 bg-[#101324] p-3 text-white";
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white"><div className="mx-auto max-w-3xl">
 <Link href="/admin/seo" className="text-violet-300">← Treści i SEO</Link><h1 className="mt-6 text-4xl font-black">Nowy artykuł</h1>
 {state==="loading"&&<p role="status">Sprawdzam dostęp…</p>}
 {state==="denied"&&<p role="alert">Brak wymaganych uprawnień redakcyjnych.</p>}
 {state==="error"&&<p role="alert">Nie udało się pobrać kategorii.</p>}
 {state==="ready"&&<form onSubmit={save} className="mt-8 space-y-5">
 <fieldset disabled={saving||saved} className="space-y-5">
 <label className="block">Tytuł artykułu<input className={field} required maxLength={180} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></label>
 <label className="block">Adres URL (slug)<input className={field} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} value={form.slug} onChange={e=>setForm(f=>({...f,slug:e.target.value}))}/><span className="text-xs text-zinc-400">/inspiracje/artykul/{form.slug}</span></label>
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
