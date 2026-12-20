"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";

type Settings={enabled:boolean;articles_per_week:number;seasonal_content:boolean;refresh_existing:boolean;updated_at:string};
function errorMessage(message:string){
 if(message.includes("OWNER_MFA_REQUIRED"))return "Wymagane potwierdzenie dwuetapowe.";
 if(message.includes("SETTINGS_CONFLICT"))return "Ustawienia zmieniły się w innej sesji. Odśwież przed zapisem.";
 if(message.includes("FORBIDDEN"))return "Brak wymaganych uprawnień.";
 return "Nie udało się potwierdzić operacji. Odśwież ustawienia przed ponowieniem.";
}
export default function AutomationSettings(){
 const [settings,setSettings]=useState<Settings|null>(null);
 const [owner,setOwner]=useState(false);
 const [week,setWeek]=useState(3),[seasonal,setSeasonal]=useState(true),[refresh,setRefresh]=useState(true);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("Ładowanie…");
 const [reload,setReload]=useState(0);
 function accept(s:Settings){setSettings(s);setWeek(s.articles_per_week);setSeasonal(s.seasonal_content);setRefresh(s.refresh_existing);}
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=createPartyPlayAuthClient();
    const {data:access,error}=await client.rpc("zagraj_admin_my_access");
    if(!active)return;
    if(error||!access?.authorized||!(access.role==="owner"||access.permissions?.includes("articles.read"))){setMessage("Brak dostępu.");return;}
    const result=await client.rpc("zagraj_seo_settings_read");
    if(!active)return;
    if(result.error||!result.data){setMessage("Nie udało się pobrać konfiguracji.");return;}
    setOwner(access.role==="owner");accept(result.data as Settings);setMessage("");
   }catch{if(active)setMessage("Błąd połączenia.");}
  }
  void load();return()=>{active=false;};
 },[reload]);
 async function change(pause:boolean){
  if(!settings||!owner||busy)return;
  if(pause&&!window.confirm("Zatrzymać automatyczną publikację?"))return;
  setBusy(true);setMessage("");
  try{
   const client=createPartyPlayAuthClient();
   const result=pause?await client.rpc("zagraj_seo_settings_pause"):await client.rpc("zagraj_seo_settings_update",{p_week:week,p_seasonal:seasonal,p_refresh:refresh,p_expected_at:settings.updated_at});
   if(result.error||!result.data){setMessage(errorMessage(result.error?.message??""));return;}
   accept(result.data as Settings);setMessage(pause?"Automatyczna publikacja zatrzymana.":"Ustawienia zapisane.");
  }catch{setMessage(errorMessage(""));}finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#050713] px-5 py-10 text-white"><div className="mx-auto max-w-3xl space-y-5">
 <Link href="/admin/seo" className="text-violet-300">← Treści i SEO</Link>
 <h1 className="text-3xl font-bold">Ustawienia automatycznej redakcji</h1>
 <p role="status">{message}</p>
 <button disabled={busy} onClick={()=>{setSettings(null);setMessage("Ładowanie…");setReload(v=>v+1);}} className="rounded-lg border px-3 py-2">Odśwież</button>
 {settings&&<>
 <section className="space-y-3 rounded-xl border border-white/20 p-5">
 <h2 className="text-xl font-bold">Automatyczna publikacja</h2>
 <p className={settings.enabled?"text-emerald-300":"text-amber-300"}>{settings.enabled?"Włączona w konfiguracji":"Wyłączona"}</p>
 <p className="text-white/70">Status ustawienia nie potwierdza działania wykonawcy. Włączenie będzie dostępne dopiero po testach integracyjnych.</p>
 {owner&&<button disabled={busy||!settings.enabled} onClick={()=>void change(true)} className="rounded-lg border border-red-400 px-4 py-2 disabled:opacity-50">Zatrzymaj publikację</button>}
 </section>
 <form onSubmit={e=>{e.preventDefault();void change(false);}} className="space-y-4 rounded-xl border border-white/20 p-5">
 <h2 className="text-xl font-bold">Plan redakcyjny</h2>
 <fieldset disabled={!owner||busy} className="space-y-4">
 <label className="block">Artykuły tygodniowo <select value={week} onChange={e=>setWeek(Number(e.target.value))} className="ml-3 rounded border bg-[#101324] p-2">{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 <label className="flex items-center gap-3"><input type="checkbox" checked={seasonal} onChange={e=>setSeasonal(e.target.checked)}/> Treści sezonowe</label>
 <label className="flex items-center gap-3"><input type="checkbox" checked={refresh} onChange={e=>setRefresh(e.target.checked)}/> Aktualizacja starszych artykułów</label>
 {owner&&<button type="submit" className="rounded-lg bg-violet-600 px-4 py-2 disabled:opacity-50">Zapisz ustawienia</button>}
 </fieldset>
 {!owner&&<p className="text-white/70">Podgląd konfiguracji. Zmiany może wprowadzić właściciel.</p>}
 <p className="text-sm text-white/70">Ostatnia zmiana: {new Date(settings.updated_at).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw"})}</p>
 {owner&&<Link href="/admin/bezpieczenstwo" className="text-sm underline">Ustawienia bezpieczeństwa konta (2FA)</Link>}
 </form></>}
 </div></main>;
}
