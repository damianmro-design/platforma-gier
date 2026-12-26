"use client";
import qrcode from "qrcode-generator";
import { useEffect, useState } from "react";
const STATUS_LABELS: Record<string,string> = {pending:"Oczekujące",qualified:"Zweryfikowane",rewarded:"Nagrodzone",rejected:"Odrzucone"};
const playHref=(href?:string|null)=>href&&/^(\/(?!\/)|https:\/\/)/.test(href)?href:null;
const REDEEM_ERRORS: Record<string,string> = {no_starters_left:"Wszystkie darmowe miejsca są już zajęte.",starter_available:"Masz jeszcze darmowe miejsce na grę. Odśwież stronę i wybierz ją bez Klucza.",insufficient_keys:"Nie masz już wolnego Klucza. Zaproś kolejną osobę.",unavailable:"Tej gry nie można teraz odblokować. Klucz został na Twoim koncie.",ineligible:"Potwierdź adres e-mail, aby korzystać z Kluczy.",disabled:"Odblokowywanie gier jest chwilowo wyłączone. Klucz został na Twoim koncie."};
type RewardNotice={id:string;reward_type:"key"|"tokens";amount:number;rewarded_at:string};
type Dashboard={notifications?:RewardNotice[]|null;enabled:boolean;code:string;keys:number;starter_slots:number;starters_free:number;counts:{total:number;rewarded:number;pending:number;rejected:number};games:{slug:string;title:string;href?:string|null;owned:boolean}[];history:{status:string;created_at:string;rewarded_at:string|null}[]};
// Wyłącznie lokalny stan demonstracyjny; żaden odczyt ani zapis do API.
const demo: Dashboard = {
 enabled: true, code: "DEMO-IPHONE", keys: 1, starter_slots: 3, starters_free: 3,
 counts: {total:2,rewarded:1,pending:1,rejected:0},
 notifications: [{id:"demo-notice",reward_type:"key",amount:1,rewarded_at:"2026-12-26T12:00:00Z"}],
 games: [{slug:"zasieg",title:"Zasięg",owned:true}, ...[
 ["licytacja","Licytacja"],["co-wy-na-to","Co Wy na To?"],["quiz","Quiz testowy"],["gra-4","Gra testowa 4"],["gra-5","Gra testowa 5"],["gra-6","Gra testowa 6"]
 ].map(([slug,title])=>({slug,title,owned:false}))],
 history:[{status:"rewarded",created_at:"2026-12-25T10:00:00Z",rewarded_at:"2026-12-26T12:00:00Z"},{status:"pending",created_at:"2026-12-26T10:00:00Z",rewarded_at:null}]
};
async function request(slug?:string,notificationId?:string,starter=false):Promise<Dashboard>{
 if(notificationId) demo.notifications=demo.notifications?.filter(n=>n.id!==notificationId);
 else if(slug){
  const game=demo.games.find(g=>g.slug===slug);
  if(!game || game.owned) throw new Error(REDEEM_ERRORS.unavailable);
  if(starter){if(demo.starters_free<1)throw new Error(REDEEM_ERRORS.no_starters_left);demo.starters_free--;}
  else {if(demo.starters_free>0)throw new Error(REDEEM_ERRORS.starter_available);if(demo.keys<1)throw new Error(REDEEM_ERRORS.insufficient_keys);demo.keys--;}
  game.owned=true;
 }
 return JSON.parse(JSON.stringify(demo)) as Dashboard;
}
export default function ReferralsPage(){
 const [data,setData]=useState<Dashboard|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [showQr,setShowQr]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 useEffect(()=>{let active=true;request().then(d=>{if(active){setData(d);const slug=new URLSearchParams(window.location.search).get("gra");if(d.enabled && (d.starters_free>0||d.keys>0) && d.games.some((g:{slug:string;owned:boolean})=>g.slug===slug&&!g.owned))setSelected(slug);}}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 const [origin,setOrigin]=useState("");
 useEffect(()=>setOrigin(window.location.origin),[]);
 const free=data?.starters_free??0;
 const link=data?.code&&origin?origin+"/?ref="+encodeURIComponent(data.code):"";
 const qrImage=showQr&&link?(()=>{const qr=qrcode(0,"M");qr.addData(link);qr.make();return qr.createDataURL(6,24);})():null;
 async function share(){try{if(navigator.share){await navigator.share({title:"Podgląd zaGRAj",text:"Test programu poleceń, bez prawdziwych nagród.",url:link});}else{await navigator.clipboard.writeText(link);setNotice("Link skopiowany.");}}catch(e){if(!(e instanceof DOMException && e.name==="AbortError"))setNotice("Skopiuj link ręcznie.");}}
 async function readNotification(id:string){try{await request(undefined,id);setData(previous=>previous?{...previous,notifications:previous.notifications?.filter(n=>n.id!==id)}:previous);}catch{setError("Nie udało się oznaczyć powiadomienia jako przeczytane.");}}
 async function redeem(){if(!selected||busy)return;setBusy(true);setError("");try{await request(selected,undefined,free>0);setSelected(null);setNotice("Gra jest dostępna w Twojej kolekcji.");try{setData(await request());}catch{setNotice("Gra odblokowana. Odśwież stronę, aby zobaczyć aktualne saldo.");}}catch(e){setError(e instanceof Error?e.message:"Spróbuj ponownie.");}finally{setBusy(false);}}
 return <main className="min-h-screen bg-[#050713] text-white px-4 py-8"><section className="mx-auto max-w-2xl space-y-5">
 <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-amber-100 text-sm"><strong>PODGLĄD • dane fikcyjne</strong><p>Nie korzysta z kont, bazy ani prawdziwych nagród. Odświeżenie resetuje test.</p><button type="button" className="mt-2 underline" onClick={()=>window.location.reload()}>Zresetuj test</button></div>
 <h1 className="text-3xl font-black">Zaproś do gry</h1>
 {error&&<p role="alert" className="rounded-xl bg-red-950 p-3">{error}</p>}
 {notice&&<p role="status" className="text-emerald-300">{notice}</p>}
 {!data&&!error&&<p role="status">Wczytywanie poleceń…</p>}
 {data&&!data.enabled&&<p>Program poleceń nie jest jeszcze dostępny.</p>}
 {data?.enabled&&<>
 {data.notifications?.map(n=><div key={n.id} className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4"><p className="font-bold text-emerald-200">Nowa nagroda za polecenie!</p><p>{n.reward_type==="key"?"+1 Klucz do gry":`+${n.amount} Żetonów`}</p><button type="button" onClick={()=>void readNotification(n.id)} className="mt-2 text-sm underline">Oznacz jako przeczytane</button></div>)}
 <p className="text-zinc-300">Zaproś znajomych i rozbuduj swoją kolekcję gier.</p>
 <div className="grid grid-cols-3 gap-2">{[["Polecenia",data.counts.total],["Skuteczne",data.counts.rewarded],["Klucze",data.keys]].map(([label,value])=><div key={label} className="rounded-2xl bg-[#24203c] p-3"><strong className="block text-2xl">{value}</strong><span className="text-xs">{label}</span></div>)}</div>
 <label className="block text-sm" htmlFor="ref-link">Twój link polecający</label><input id="ref-link" readOnly value={link} onFocus={e=>e.target.select()} className="w-full rounded-xl bg-[#16182a] p-3 text-base"/>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link);setNotice("Link skopiowany.");}catch{setNotice("Zaznacz i skopiuj link ręcznie.");}}} className="w-full rounded-xl border border-violet-400 p-3">Kopiuj link</button>
 <button onClick={share} className="w-full rounded-xl bg-violet-700 p-3 font-bold">Udostępnij link</button>
 <button type="button" aria-expanded={showQr} onClick={()=>setShowQr(v=>!v)} className="w-full rounded-xl border border-violet-400 p-3">{showQr?"Ukryj kod QR":"Pokaż kod QR"}</button>
 {qrImage&&<section className="rounded-2xl bg-white p-4 text-center text-black"><h2 className="font-bold">Zeskanuj i otwórz podgląd zaGRAj!</h2><img src={qrImage} alt="Kod QR indywidualnego linku polecającego" className="mx-auto h-auto w-full max-w-[280px]" /><p className="break-all text-xs">{link}</p></section>}
 <h2 className="text-xl font-bold">Twoja kolekcja ({data.games.filter(g=>g.owned).length}/{data.games.length})</h2>
 {free>0&&<p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-100">Wybierz gry, w które chcesz grać bez limitu. Zostało do wybrania: <strong>{free} z {data.starter_slots}</strong>.</p>}
 <div className="space-y-2">{data.games.map(g=><div key={g.slug} className="flex items-center justify-between gap-3 rounded-xl bg-[#16182a] p-3"><span>{g.title}</span>{g.owned?(playHref(g.href)?<a href={playHref(g.href)!} aria-label={`Zagraj: ${g.title}`} className="rounded-lg border border-emerald-400/40 px-3 py-2 text-sm font-bold text-emerald-300">Zagraj</a>:<span className="text-sm text-emerald-300">Odblokowana</span>):<button disabled={busy||(free<1&&data.keys<1)} onClick={()=>setSelected(g.slug)} className="rounded-lg bg-violet-700 px-3 py-2 text-sm disabled:opacity-40">{free>0?"Wybieram":"1 Klucz"}</button>}</div>)}</div>
 {selected&&<section className="rounded-xl border border-violet-400 p-4"><p>{free>0?`Dodać ${data.games.find(g=>g.slug===selected)?.title} do swoich darmowych gier? Wyboru nie można później zmienić.`:`Odblokować ${data.games.find(g=>g.slug===selected)?.title} za 1 Klucz?`}</p><div className="mt-3 flex gap-3"><button disabled={busy} onClick={()=>setSelected(null)}>Anuluj</button><button disabled={busy} onClick={redeem} className="rounded-lg bg-violet-700 p-2">Potwierdź</button></div></section>}
 <h2 className="text-xl font-bold">Historia poleceń</h2>
 <p className="text-sm text-zinc-400">Oczekujące: {data.counts.pending}</p>
 {data.history.length===0?<p>Nie masz jeszcze poleceń.</p>:data.history.map((h,i)=><div key={i} className="flex justify-between rounded-xl bg-[#16182a] p-3"><time>{new Date(h.created_at).toLocaleDateString("pl-PL")}</time><span>{STATUS_LABELS[h.status]||h.status}</span></div>)}
 </>}
 </section></main>;
}
