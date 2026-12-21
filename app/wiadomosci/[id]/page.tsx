"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import ChatControls from "../chat-controls";
import Typing from "../typing";
import MessageReactions from "../message-reactions";
import { useEffect,useState,useRef,useLayoutEffect } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { getReactions,getMyRewardLevel,type ChatReaction,getMessages,sendMessage,sendReply,markRead,subscribeToChat,setBlock,reportMessage,getInbox,sendErrorMessage,type ChatMessage } from "@/lib/zagadaj-client";
export default function ChatPage(){
 const {id}=useParams<{id:string}>();
 const [identity,setIdentity]=useState<string|null|undefined>(undefined);
 useEffect(()=>{const client=createPartyPlayAuthClient();let active=true;let seq=0;const apply=(u:{id:string;is_anonymous?:boolean}|null)=>{if(active)setIdentity(u&&!u.is_anonymous?u.id:null);};const {data:{subscription}}=client.auth.onAuthStateChange((_e,s)=>{seq++;apply(s?.user??null);});const initial=seq;void client.auth.getUser().then(({data})=>{if(seq===initial)apply(data.user);}).catch(()=>{if(seq===initial)apply(null);});return()=>{active=false;subscription.unsubscribe();};},[]);
 if(identity===undefined)return <p>Sprawdzamy konto…</p>;
 if(!identity)return <Link href={process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1"?"/demo-login":"/login"}>Zaloguj się ponownie</Link>;
 return <ChatSession key={identity+":"+id} id={id} identity={identity}/>;
}
function ChatSession({id,identity}:{id:string;identity:string}){
 const [me,setMe]=useState("");
 const [other,setOther]=useState("");
 const [otherName,setOtherName]=useState("");
 const [messages,setMessages]=useState<ChatMessage[]>([]);
 const [reactionRows,setReactionRows]=useState<ChatReaction[]>([]);
 const [rewardLevel,setRewardLevel]=useState<number|null>(null);
 const reactionSeq=useRef(0);
 const reactionIds=messages.map(m=>m.id).join(",");
 async function refreshReactions(){
   const seq=++reactionSeq.current;
   const ids=reactionIds?reactionIds.split(",").map(Number):[];
   const [rows,level]=await Promise.all([getReactions(ids),getMyRewardLevel()]);
   if(seq===reactionSeq.current){setReactionRows(rows);setRewardLevel(level);}
 }
 const [body,setBody]=useState("");
 const [reply,setReply]=useState<number|null>(null);
 const composer=useRef<HTMLTextAreaElement>(null);
 const quoted=messages.find(m=>m.id===reply);
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 useEffect(()=>{
   if(!ready)return;
   const refresh=()=>{if(document.visibilityState==="visible")void refreshReactions().catch(()=>{});};
   refresh();
   const timer=setInterval(refresh,15000);
   document.addEventListener("visibilitychange",refresh);
   return()=>{reactionSeq.current++;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
 },[ready,reactionIds,identity]);

 const [busy,setBusy]=useState(false);
 const [blocked,setBlocked]=useState(false);
 async function verifyIdentity(){const {data}=await createPartyPlayAuthClient().auth.getUser();if(data.user?.id!==identity||data.user.is_anonymous)throw new Error("Session changed");}
 const [more,setMore]=useState(false);
 const [connection,setConnection]=useState("");
 const [report,setReport]=useState<number|null>(null);
 const [reason,setReason]=useState<"spam"|"harassment"|"threat"|"other">("spam");
 const generation=useRef(0);
 const viewport=useRef<HTMLUListElement>(null);
 const follow=useRef(true);
 const previous=useRef<{first:number;last:number;top:number;height:number}|null>(null);
 const [newBelow,setNewBelow]=useState(false);
 const [highlight,setHighlight]=useState<number|null>(null);
 function jumpToMessage(messageId:number){const el=viewport.current?.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`);if(!el)return;follow.current=false;setHighlight(messageId);el.scrollIntoView({block:"center",behavior:"instant"});el.focus({preventScroll:true});}
 useEffect(()=>{if(highlight===null)return;const timer=setTimeout(()=>setHighlight(null),2500);return()=>clearTimeout(timer);},[highlight]);
 function jumpToLatest(){const el=viewport.current;if(el){el.scrollTop=el.scrollHeight;follow.current=true;setNewBelow(false);}}
 useLayoutEffect(()=>{
   const el=viewport.current;if(!el||!ready||!messages.length)return;
   const first=messages[0].id,last=messages[messages.length-1].id;
   const old=previous.current;
   if(!old||follow.current){el.scrollTop=el.scrollHeight;setNewBelow(false);}
   else if(first<old.first){const anchor=el.querySelector<HTMLElement>('[data-message-id="'+old.first+'"]');if(anchor)el.scrollTop=anchor.offsetTop+old.top;}
   if(old&&last>old.last&&!follow.current)setNewBelow(true);
   const anchor=el.querySelector<HTMLElement>('[data-message-id="'+first+'"]');
   previous.current={first,last,top:el.scrollTop-(anchor?.offsetTop??0),height:el.scrollHeight};
 },[messages,ready]);
 function trackScroll(){const el=viewport.current;if(!el)return;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<80;if(follow.current)setNewBelow(false);const old=previous.current;if(old){const anchor=el.querySelector<HTMLElement>('[data-message-id="'+old.first+'"]');old.top=el.scrollTop-(anchor?.offsetTop??0);}}
 useEffect(()=>{
  let active=true; let pending=false; let stop=()=>{}; let timer:ReturnType<typeof setInterval>|undefined;
  const client=createPartyPlayAuthClient();
  const refresh=async()=>{
   if(!active||pending||document.visibilityState!=="visible")return;
   pending=true;
   const seq=++generation.current;
   try{const rows=await getMessages(id);if(!active||seq!==generation.current)return;
    setMessages(old=>Array.from(new Map([...old,...rows].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));
    if(rows.length&&document.visibilityState==="visible")void markRead(id,rows[rows.length-1].id).catch(()=>{});
   }catch{if(active&&seq===generation.current)setError("Nie udało się odświeżyć rozmowy.");}finally{pending=false;}
  };
  const onVisible=()=>void refresh();
  setReady(false);setMessages([]);setMe("");setOther("");setError("");setReport(null);setBody("");setReply(null);
  const {data:authListener}=client.auth.onAuthStateChange((_event,session)=>{if(!session?.user||session.user.is_anonymous||session.user.id!==identity){active=false;stop();if(timer)clearInterval(timer);setReady(false);setMessages([]);setError("Zaloguj się ponownie.");}});
  void (async()=>{
   try{
    const {data}=await client.auth.getUser();if(!active)return;
    if(!data.user||data.user.is_anonymous||data.user.id!==identity)throw new Error();
    const user=data.user.id;
    const {data:c,error:e}=await client.from("zagadaj_conversations").select("user_a,user_b").eq("id",id).single();
    if(!active)return;
    if(e||!c||![c.user_a,c.user_b].includes(user))throw new Error();
    const rows=await getMessages(id);if(!active)return;
    setMe(user);setOther(c.user_a===user?c.user_b:c.user_a);setOtherName("");void getInbox().then(list=>{const name=list.find(item=>item.conversation_id===id)?.display_name;if(active&&name)setOtherName(name);}).catch(()=>{});setMessages(rows);setMore(rows.length===50);setReady(true);
    stop=subscribeToChat(id,()=>void refresh(),s=>{if(active)setConnection(s);});
    timer=setInterval(()=>void refresh(),5000);
    document.addEventListener("visibilitychange",onVisible);
    window.addEventListener("focus",onVisible);
   }catch{if(active)setError("Rozmowa niedostępna. Sprawdź logowanie i uprawnienia.");}
  })();
  return()=>{active=false;generation.current++;stop();if(timer)clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);window.removeEventListener("focus",onVisible);authListener.subscription.unsubscribe();};
 },[id,identity]);
 async function send(){if(!ready||busy||blocked||!body.trim())return;setBusy(true);setError("");try{await verifyIdentity();if(reply===null)await sendMessage(id,body);else await sendReply(id,body,reply);await verifyIdentity();follow.current=true;setBody("");setReply(null);const rows=await getMessages(id);setMessages(old=>Array.from(new Map([...old,...rows].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));}catch(failure){setError(sendErrorMessage(failure));}finally{setBusy(false);}}
 async function older(){if(!messages.length||busy)return;setBusy(true);try{await verifyIdentity();const rows=await getMessages(id,messages[0].id);await verifyIdentity();setMessages(old=>Array.from(new Map([...rows,...old].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));setMore(rows.length===50);}catch{setError("Nie udało się pobrać historii.");}finally{setBusy(false);}}
 async function block(){if(!other||busy||!window.confirm("Zablokować gracza?"))return;setBusy(true);try{await verifyIdentity();await setBlock(other,true);await verifyIdentity();setBlocked(true);setReply(null);setBody("");window.dispatchEvent(new Event("zagraj-friends-changed"));setError("Gracz został zablokowany.");}catch{setError("Nie udało się zablokować gracza.");}finally{setBusy(false);}}
 async function submitReport(){if(report===null||busy)return;setBusy(true);try{await verifyIdentity();await reportMessage(report,reason);await verifyIdentity();setReport(null);setError("Zgłoszenie zapisane.");}catch{setError("Nie udało się zgłosić wiadomości.");}finally{setBusy(false);}}
 return <main className="min-h-screen bg-zinc-950 p-4 text-white"><section className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-white/10 bg-zinc-900 p-4"><header className="flex flex-wrap items-center justify-between gap-3"><Link href="/wiadomosci" className="text-violet-300">← Wiadomości</Link><h1 className="font-bold">{otherName||"Rozmowa prywatna"}</h1>{ready&&<button disabled={busy} onClick={()=>void block()} className="text-sm text-red-300">Zablokuj</button>}</header>
 {error&&<p role="status" className="text-amber-200">{error}</p>}
 {ready&&<><ChatControls key={me+":"+id} id={id} user={me}/><p className="text-xs text-zinc-400">{connection==="SUBSCRIBED"?"Automatyczne odświeżanie rozmowy":"Tryb okresowego odświeżania"}</p>{more&&<button disabled={busy} onClick={()=>void older()} className="text-sm text-violet-300">Wczytaj starsze wiadomości</button>}
 <ul ref={viewport} onScroll={trackScroll} aria-label="Historia rozmowy" tabIndex={0} className="relative max-h-[55dvh] min-h-32 overflow-y-auto overscroll-contain space-y-3 pr-1">{messages.map(m=><li data-message-id={m.id} key={m.id} tabIndex={-1} className={"flex rounded-2xl "+(highlight===m.id?"ring-2 ring-violet-300 ":"")+(m.sender_id===me?"justify-end":"justify-start")}><div className={"max-w-[85%] rounded-2xl p-3 "+(m.sender_id===me?"bg-violet-700":"bg-zinc-800")}>{m.reply_to_id!=null&&<button type="button" disabled={!messages.some(x=>x.id===m.reply_to_id)} onClick={()=>jumpToMessage(m.reply_to_id!)} className="mb-2 block w-full rounded-lg border-l-2 border-violet-300 bg-black/20 p-2 text-left text-xs disabled:opacity-70"><span className="block font-semibold">Odpowiedź na wiadomość</span><span className="block truncate">{messages.find(x=>x.id===m.reply_to_id)?.body??"Wczytaj starszą historię, aby zobaczyć cytat."}</span></button>}<p className="whitespace-pre-wrap break-words">{m.body}</p><time className="text-xs opacity-70" dateTime={m.created_at}>{new Date(m.created_at).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"})}</time><button type="button" disabled={busy} onClick={()=>{setReply(m.id);composer.current?.focus();}} className="ml-3 text-xs underline">Odpowiedz</button>{m.sender_id!==me&&<button onClick={()=>setReport(m.id)} className="ml-3 text-xs underline">Zgłoś</button>}<MessageReactions id={m.id} identity={identity} rows={reactionRows.filter(r=>r.message_id===m.id)} level={rewardLevel} onRefresh={refreshReactions}/></div></li>)}</ul>{newBelow&&<button type="button" onClick={jumpToLatest} className="rounded-full bg-violet-700 px-4 py-2 text-sm">↓ Nowe wiadomości</button>}
 {report!==null&&<div className="space-y-2 rounded-xl border border-white/20 p-3"><label>Powód zgłoszenia<select value={reason} onChange={e=>setReason(e.target.value as typeof reason)} className="ml-2 bg-zinc-800"><option value="spam">Spam</option><option value="harassment">Nękanie</option><option value="threat">Groźby</option><option value="other">Inny</option></select></label><div className="flex gap-4"><button disabled={busy} onClick={()=>void submitReport()}>Zgłoś</button><button onClick={()=>setReport(null)}>Anuluj</button></div></div>}
 <Typing key={me+":"+id} id={id} body={body}/>
 {reply!==null&&<div className="flex items-center gap-3 rounded-xl border-l-4 border-violet-400 bg-zinc-800 p-3"><div className="min-w-0 flex-1"><p className="text-xs font-bold text-violet-300">Odpowiadasz na wiadomość</p><p className="truncate text-sm">{quoted?.body??"Wiadomość niedostępna"}</p></div><button type="button" disabled={busy} onClick={()=>setReply(null)} aria-label="Anuluj odpowiedź" className="px-3 py-2">×</button></div>}
 <form onSubmit={e=>{e.preventDefault();void send();}} className="flex items-end gap-2"><textarea ref={composer} disabled={busy||blocked} aria-label="Wiadomość" value={body} onChange={e=>setBody(e.target.value)} maxLength={2000} rows={2} className="min-w-0 flex-1 rounded-xl bg-zinc-800 p-3" placeholder={blocked?"Gracz zablokowany":"Napisz wiadomość…"}/><button disabled={busy||blocked||!body.trim()} className="rounded-xl bg-violet-700 p-3 disabled:opacity-50">Wyślij</button></form></>}
 </section></main>;
}
