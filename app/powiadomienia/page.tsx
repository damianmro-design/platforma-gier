"use client";
import FriendsActivity from "@/components/friends-activity";
import {useEffect,useState} from "react";
import Link from "next/link";
import NotificationPreferences from "./preferences";
import RewardNotifications from "./rewards";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
type Notice={id:number;kind:string;actor_name:string;created_at:string;read_at:string|null};
export default function Notifications(){
 const [user,setUser]=useState<string|null|undefined>(undefined);
 useEffect(()=>{const client=createPartyPlayAuthClient();let active=true;let seq=0;const apply=(u:{id:string;is_anonymous?:boolean}|null)=>{if(active)setUser(u&&!u.is_anonymous?u.id:null);};const {data:{subscription}}=client.auth.onAuthStateChange((_e,s)=>{seq++;apply(s?.user??null);});const initial=seq;void client.auth.getUser().then(({data})=>{if(seq===initial)apply(data.user);}).catch(()=>{if(seq===initial)apply(null);});return()=>{active=false;subscription.unsubscribe();};},[]);
 if(user===undefined)return <p>Ładowanie…</p>;
 if(!user)return <Link href="/login">Zaloguj się</Link>;
 return <NotificationSession key={user} user={user}/>;
}
function NotificationSession({user}:{user:string}){
 const [rows,setRows]=useState<Notice[]>([]);
 const [loading,setLoading]=useState(false);
 const [busy,setBusy]=useState(false);
 const [more,setMore]=useState(false);
 const [error,setError]=useState("");
 const [only,setOnly]=useState(false);
 const [revision,setRevision]=useState(0);
 useEffect(()=>{if(!user||busy||loading)return;let active=true;let pending=false;const refresh=async()=>{if(pending||document.visibilityState!=="visible")return;pending=true;try{const client=createPartyPlayAuthClient();const {data:auth}=await client.auth.getUser();if(!active||auth.user?.id!==user)return;const {data,error}=await client.rpc("zagraj_notification_list",{p_limit:30});if(!active||error)return;const latest=(data??[]) as Notice[];setRows(old=>{const cutoff=latest[latest.length-1]?.id;return [...latest,...(latest.length===30&&cutoff!==undefined?old.filter(n=>n.id<cutoff):[])];});if(latest.length<30)setMore(false);}catch{/* preserve existing feed on transient errors */}finally{pending=false;}};const timer=setInterval(()=>void refresh(),30000);const focus=()=>void refresh();window.addEventListener("focus",focus);document.addEventListener("visibilitychange",focus);return()=>{active=false;clearInterval(timer);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);};},[user,busy,loading,revision]);

 useEffect(()=>{let active=true;setRows([]);setMore(false);if(!user)return;setLoading(true);setError("");void (async()=>{try{const {data,error}=await createPartyPlayAuthClient().rpc("zagraj_notification_list",{p_limit:30});if(error)throw error;if(active){setRows((data??[]) as Notice[]);setMore((data??[]).length===30);}}catch{if(active)setError("Nie udało się pobrać powiadomień.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[user,revision]);
 async function act(kind:"more"|"read"|"all",id:number){if(busy||!user)return;setBusy(true);setError("");try{const client=createPartyPlayAuthClient();const {data:auth}=await client.auth.getUser();if(auth.user?.id!==user)throw Error();const {data,error}=kind==="more"?await client.rpc("zagraj_notification_list",{p_before:id,p_limit:30}):kind==="read"?await client.rpc("zagraj_notification_read",{p_id:id}):await client.rpc("zagraj_notification_read_all",{p_through:id});if(error)throw error;if(kind==="more"){setRows(old=>[...old,...((data??[]) as Notice[]).filter(n=>!old.some(o=>o.id===n.id))]);setMore((data??[]).length===30);}else{setRows(old=>old.map(n=>(kind==="all"?n.id<=id:n.id===id)?{...n,read_at:n.read_at??new Date().toISOString()}:n));window.dispatchEvent(new Event("zagraj-notifications-changed"));}}catch{setError("Nie udało się wykonać operacji.");}finally{setBusy(false);}}
 return <main className="mx-auto max-w-2xl space-y-4 p-5 text-white"><Link href="/">← zaGRAj</Link><h1 className="text-2xl font-bold">Powiadomienia</h1>{user===undefined?<p>Ładowanie…</p>:!user?<Link href="/login">Zaloguj się</Link>:<><FriendsActivity/><NotificationPreferences key={user} user={user}/><div className="flex flex-wrap gap-3"><button disabled={busy||loading} onClick={()=>setRevision(v=>v+1)}>Odśwież</button><button aria-pressed={only} onClick={()=>setOnly(v=>!v)}>{only?"Pokaż wszystkie":"Tylko nieprzeczytane"}</button><button disabled={busy||loading||!rows.length} onClick={()=>void act("all",rows[0].id)}>Oznacz wszystkie powiadomienia znajomych jako przeczytane</button></div><RewardNotifications key={user} user={user} only={only} revision={revision}/>{error&&<p role="alert">{error}</p>}{loading?<p>Ładowanie…</p>:<ul className="space-y-2">{rows.filter(n=>!only||!n.read_at).map(n=><li key={n.id} className={"rounded-xl border border-white/10 p-4 "+(!n.read_at?"bg-violet-950":"bg-zinc-900")}><p className="font-bold">{n.kind==="friend_request"?"Nowe zaproszenie do znajomych":"Zaakceptowane zaproszenie"}</p><p>{n.actor_name}</p><time className="text-xs text-zinc-400">{new Date(n.created_at).toLocaleString("pl-PL")}</time><div className="mt-2 flex gap-3"><Link href="/wiadomosci">Przejdź do znajomych</Link>{!n.read_at&&<button disabled={busy} onClick={()=>void act("read",n.id)}>Oznacz jako przeczytane</button>}</div></li>)}</ul>}{!loading&&!rows.some(n=>!only||!n.read_at)&&<p>Brak powiadomień w załadowanych wynikach.</p>}{more&&rows.length>0&&<button disabled={busy||loading} onClick={()=>void act("more",rows[rows.length-1].id)}>Wczytaj starsze</button>}</>}</main>;
}
