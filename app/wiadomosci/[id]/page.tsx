"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useChatStatus } from "../chat-controls";
import FramedAvatar from "@/components/framed-avatar";
import { INBOX_CHANGED } from "../sidebar";
import Typing from "../typing";
import MessageReactions from "../message-reactions";
import InviteCard from "../invite-card";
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
 const [otherAvatar,setOtherAvatar]=useState<{avatar:string;frame:string}|null>(null);
 const [menu,setMenu]=useState(false);
 const status=useChatStatus(id,me);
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
    if(rows.length&&document.visibilityState==="visible")void markRead(id,rows[rows.length-1].id).then(()=>window.dispatchEvent(new Event(INBOX_CHANGED))).catch(()=>{});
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
    setMe(user);setOther(c.user_a===user?c.user_b:c.user_a);setOtherName("");setOtherAvatar(null);void getInbox().then(list=>{const entry=list.find(item=>item.conversation_id===id);if(active&&entry){setOtherName(entry.display_name);setOtherAvatar({avatar:entry.avatar??"avatar-01",frame:entry.frame_id??"classic"});}}).catch(()=>{});setMessages(rows);setMore(rows.length===50);setReady(true);
    stop=subscribeToChat(id,()=>void refresh(),s=>{if(active)setConnection(s);});
    timer=setInterval(()=>void refresh(),5000);
    document.addEventListener("visibilitychange",onVisible);
    window.addEventListener("focus",onVisible);
   }catch{if(active)setError("Rozmowa niedostępna. Sprawdź logowanie i uprawnienia.");}
  })();
  return()=>{active=false;generation.current++;stop();if(timer)clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);window.removeEventListener("focus",onVisible);authListener.subscription.unsubscribe();};
 },[id,identity]);
 async function send(){if(!ready||busy||blocked||!body.trim())return;setBusy(true);setError("");try{await verifyIdentity();if(reply===null)await sendMessage(id,body);else await sendReply(id,body,reply);await verifyIdentity();follow.current=true;setBody("");setReply(null);window.dispatchEvent(new Event(INBOX_CHANGED));const rows=await getMessages(id);setMessages(old=>Array.from(new Map([...old,...rows].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));}catch(failure){setError(sendErrorMessage(failure));}finally{setBusy(false);}}
 async function older(){if(!messages.length||busy)return;setBusy(true);try{await verifyIdentity();const rows=await getMessages(id,messages[0].id);await verifyIdentity();setMessages(old=>Array.from(new Map([...rows,...old].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));setMore(rows.length===50);}catch{setError("Nie udało się pobrać historii.");}finally{setBusy(false);}}
 async function block(){setMenu(false);if(!other||busy||!window.confirm("Zablokować gracza? Nie będziecie mogli do siebie pisać."))return;setBusy(true);try{await verifyIdentity();await setBlock(other,true);await verifyIdentity();setBlocked(true);setReply(null);setBody("");window.dispatchEvent(new Event("zagraj-friends-changed"));setError("Gracz został zablokowany.");}catch{setError("Nie udało się zablokować gracza.");}finally{setBusy(false);}}
 async function submitReport(){if(report===null||busy)return;setBusy(true);try{await verifyIdentity();await reportMessage(report,reason);await verifyIdentity();setReport(null);setError("Zgłoszenie zapisane.");}catch{setError("Nie udało się zgłosić wiadomości.");}finally{setBusy(false);}}
 const name=otherName||"Rozmowa";
 const day=(iso:string)=>new Date(iso).toDateString();
 const stamp=(iso:string)=>{const d=new Date(iso);const today=new Date().toDateString()===d.toDateString();return (today?"":d.toLocaleDateString("pl-PL",{day:"numeric",month:"long"})+", ")+d.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"});};
 return <div className="flex h-full min-h-0 flex-col">
 <header className="flex items-center gap-2 border-b border-white/10 px-2 py-2 sm:px-4">
  <Link href="/wiadomosci" aria-label="Wróć do listy czatów" className="grid h-9 w-9 place-items-center rounded-full text-lg text-violet-300 hover:bg-white/10 md:hidden">←</Link>
  {other&&!blocked?<Link href={"/gracz/"+encodeURIComponent(other)} title="Zobacz profil gracza" className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl py-0.5 pr-2 hover:bg-white/5">{otherAvatar?<FramedAvatar id={otherAvatar.avatar} size={32} frameId={otherAvatar.frame} verifiedLevel={15}/>:<span className="h-11 w-11 rounded-full bg-white/10"/>}<HeaderTitle name={name} blocked={blocked} status={status}/></Link>:<>{otherAvatar?<FramedAvatar id={otherAvatar.avatar} size={32} frameId={otherAvatar.frame} verifiedLevel={15}/>:<span className="h-11 w-11 rounded-full bg-white/10"/>}<HeaderTitle name={name} blocked={blocked} status={status}/></>}
  {ready&&<div className="relative"><button type="button" onClick={()=>setMenu(v=>!v)} aria-expanded={menu} aria-label="Opcje rozmowy" className="grid h-9 w-9 place-items-center rounded-full text-xl text-violet-300 hover:bg-white/10">⋯</button>{menu&&<div role="menu" className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-2xl border border-white/10 bg-zinc-800 py-1 shadow-2xl"><button type="button" role="menuitem" disabled={status.busy||status.muted===null} onClick={()=>{setMenu(false);void status.toggleMute();}} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-white/10">{status.muted?"🔔 Włącz powiadomienia":"🔕 Wycisz powiadomienia"}</button><button type="button" role="menuitem" disabled={busy||blocked} onClick={()=>void block()} className="block w-full px-4 py-2.5 text-left text-sm text-red-300 hover:bg-white/10">⛔ Zablokuj gracza</button></div>}</div>}
 </header>
 {(error||status.error)&&<p role="status" className="border-b border-white/10 bg-amber-400/10 px-4 py-2 text-sm text-amber-100">{error||status.error}</p>}
 {!ready&&!error&&<p className="p-6 text-sm text-zinc-400">Wczytywanie rozmowy…</p>}
 {ready&&<>
 <ul ref={viewport} onScroll={trackScroll} onClick={()=>setMenu(false)} aria-label="Historia rozmowy" tabIndex={0} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">
  {more&&<li className="mb-3 text-center"><button disabled={busy} onClick={()=>void older()} className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-zinc-200">Wczytaj starsze wiadomości</button></li>}
  {messages.length===0&&<li className="py-10 text-center text-sm text-zinc-400"><span className="text-3xl">👋</span><span className="mt-2 block">Napisz pierwszą wiadomość do {name}.</span></li>}
  {messages.map((m,i)=>{const mine=m.sender_id===me;const prev=messages[i-1];const next=messages[i+1];const gap=!prev||day(prev.created_at)!==day(m.created_at)||new Date(m.created_at).getTime()-new Date(prev.created_at).getTime()>3600000;const firstOfGroup=gap||prev.sender_id!==m.sender_id;const lastOfGroup=!next||next.sender_id!==m.sender_id||day(next.created_at)!==day(m.created_at)||new Date(next.created_at).getTime()-new Date(m.created_at).getTime()>3600000;const quotedMessage=m.reply_to_id!=null?messages.find(x=>x.id===m.reply_to_id):undefined;const rows=reactionRows.filter(r=>r.message_id===m.id);return <li data-message-id={m.id} key={m.id} tabIndex={-1} className={(firstOfGroup?"mt-3 ":"mt-0.5 ")+"outline-none"}>
   {gap&&<p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{stamp(m.created_at)}</p>}
   <div className={"group flex items-end gap-2 "+(mine?"flex-row-reverse":"")}>
    {!mine&&<span className="w-7 shrink-0">{lastOfGroup&&otherAvatar&&<FramedAvatar id={otherAvatar.avatar} size={20} frameId="classic" verifiedLevel={1}/>}</span>}
    <div className={"flex max-w-[78%] flex-col "+(mine?"items-end":"items-start")}>
     {quotedMessage!==undefined||m.reply_to_id!=null?<button type="button" disabled={!quotedMessage} onClick={()=>jumpToMessage(m.reply_to_id!)} className={"mb-[-8px] max-w-full rounded-2xl bg-white/[.06] px-3 pb-3 pt-1.5 text-left text-xs text-zinc-400 "+(mine?"mr-1":"ml-1")}><span className="block font-semibold text-zinc-300">↩ {mine?"Odpowiedziałeś":"Odpowiedź"}</span><span className="block truncate">{quotedMessage?.body??"Wcześniejsza wiadomość"}</span></button>:null}
     <div title={stamp(m.created_at)} className={"relative whitespace-pre-wrap break-words px-3.5 py-2 text-[15px] leading-snug "+(mine?"bg-violet-600 text-white ":"bg-zinc-800 text-zinc-100 ")+(highlight===m.id?"ring-2 ring-violet-300 ":"")+(mine?"rounded-[20px] "+(firstOfGroup?"":"rounded-tr-md ")+(lastOfGroup?"":"rounded-br-md"):"rounded-[20px] "+(firstOfGroup?"":"rounded-tl-md ")+(lastOfGroup?"":"rounded-bl-md"))}><InviteCard body={m.body} at={m.created_at}/></div>
     <MessageReactions id={m.id} identity={identity} rows={rows} level={rewardLevel} onRefresh={refreshReactions} mine={mine}/>
    </div>
    <div className="flex shrink-0 items-center gap-0.5 self-center opacity-60 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
     <button type="button" disabled={busy||blocked} onClick={()=>{setReply(m.id);composer.current?.focus();}} aria-label="Odpowiedz na wiadomość" title="Odpowiedz" className="grid h-7 w-7 place-items-center rounded-full text-sm text-zinc-400 hover:bg-white/10 hover:text-white">↩</button>
     {!mine&&<button type="button" onClick={()=>setReport(m.id)} aria-label="Zgłoś wiadomość" title="Zgłoś" className="grid h-7 w-7 place-items-center rounded-full text-xs text-zinc-400 hover:bg-white/10 hover:text-white">⚑</button>}
    </div>
   </div>
  </li>;})}
  <li><Typing key={me+":"+id} id={id} body={body}/></li>
 </ul>
 {newBelow&&<div className="relative"><button type="button" onClick={jumpToLatest} className="absolute -top-12 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-4 py-2 text-sm font-bold shadow-lg">↓ Nowe wiadomości</button></div>}
 {report!==null&&<div className="mx-3 mb-2 space-y-3 rounded-2xl border border-white/10 bg-zinc-800 p-4"><p className="text-sm font-bold">Zgłoś wiadomość</p><p className="text-xs text-zinc-400">Administrator zobaczy treść tej jednej wiadomości. Rozmówca nie dowie się, kto zgłosił.</p><select value={reason} onChange={e=>setReason(e.target.value as typeof reason)} className="w-full rounded-xl bg-zinc-900 p-2.5 text-sm"><option value="spam">Spam</option><option value="harassment">Nękanie</option><option value="threat">Groźby</option><option value="other">Inny powód</option></select><div className="flex justify-end gap-2"><button type="button" onClick={()=>setReport(null)} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Anuluj</button><button type="button" disabled={busy} onClick={()=>void submitReport()} className="rounded-full bg-red-500/80 px-4 py-2 text-sm font-bold">Zgłoś</button></div></div>}
 {reply!==null&&<div className="mx-3 mb-1 flex items-center gap-3 rounded-2xl bg-white/[.06] px-4 py-2"><div className="min-w-0 flex-1"><p className="text-xs font-bold text-violet-300">Odpowiadasz{quoted&&quoted.sender_id!==me?" "+name:" sobie"}</p><p className="truncate text-sm text-zinc-300">{quoted?.body??"Wiadomość niedostępna"}</p></div><button type="button" disabled={busy} onClick={()=>setReply(null)} aria-label="Anuluj odpowiedź" className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/10">×</button></div>}
 <form onSubmit={e=>{e.preventDefault();void send();}} className="flex items-end gap-2 border-t border-white/10 p-3"><textarea ref={composer} disabled={busy||blocked} aria-label="Wiadomość" value={body} onChange={e=>setBody(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}} maxLength={2000} rows={1} className="max-h-32 min-h-[42px] min-w-0 flex-1 resize-none rounded-[21px] bg-white/[.07] px-4 py-2.5 text-[15px] outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-violet-500/60" placeholder={blocked?"Gracz zablokowany":"Aa"}/><button disabled={busy||blocked||!body.trim()} aria-label="Wyślij" className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-violet-600 text-lg disabled:bg-transparent disabled:text-zinc-600">➤</button></form>
 </>}
 </div>;
}

function HeaderTitle({name,blocked,status}:{name:string;blocked:boolean;status:{online:boolean;muted:boolean|null}}){
 return <div className="min-w-0 flex-1"><h1 className="truncate font-bold leading-tight">{name}</h1>{(blocked||status.online||status.muted)&&<p className="flex items-center gap-1.5 text-xs text-zinc-400">{status.online&&!blocked&&<span aria-hidden className="h-2 w-2 rounded-full bg-green-500"/>}{blocked?"Zablokowany":status.online?"Aktywny teraz":"Powiadomienia wyciszone"}</p>}</div>;
}
