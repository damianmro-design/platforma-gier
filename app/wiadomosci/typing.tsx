"use client";
import {useEffect,useRef,useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
export default function Typing({id,body}:{id:string;body:string}){
 const [typing,setTyping]=useState(false);
 const last=useRef(0);
 const stop=useRef<ReturnType<typeof setTimeout>|null>(null);
 const queue=useRef<Promise<unknown>>(Promise.resolve());
 const signal=useRef<(value:boolean)=>void>(()=>{});
 useEffect(()=>{
  let active=true;let pending=false;
  const client=createPartyPlayAuthClient();
  signal.current=(value)=>{queue.current=queue.current.catch(()=>{}).then(()=>{if(!active&&value)return;return client.rpc("zagadaj_set_typing",{p_conversation:id,p_typing:value});});};
  const poll=async()=>{if(pending||document.visibilityState!=="visible")return;pending=true;try{const {data,error}=await client.rpc("zagadaj_is_typing",{p_conversation:id});if(active)setTyping(!error&&data===true);}catch{if(active)setTyping(false);}finally{pending=false;}};
  const visibility=()=>{if(document.visibilityState!=="visible"){setTyping(false);signal.current(false);last.current=0;if(stop.current)clearTimeout(stop.current);}else void poll();};
  setTyping(false);last.current=0;void poll();const timer=setInterval(()=>void poll(),3000);
  document.addEventListener("visibilitychange",visibility);
  return()=>{active=false;clearInterval(timer);if(stop.current)clearTimeout(stop.current);signal.current(false);document.removeEventListener("visibilitychange",visibility);};
 },[id]);
 useEffect(()=>{
  if(stop.current)clearTimeout(stop.current);
  if(!body.trim()||document.visibilityState!=="visible"){signal.current(false);last.current=0;return;}
  if(Date.now()-last.current>=2500){last.current=Date.now();signal.current(true);}
  stop.current=setTimeout(()=>{signal.current(false);last.current=0;},3500);
  return()=>{if(stop.current)clearTimeout(stop.current);};
 },[body,id]);
 return <div aria-live="polite" className="mt-2 min-h-6 pl-9">{typing&&<span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-2" aria-label="Rozmówca pisze wiadomość"><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]"/><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]"/><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400"/></span>}</div>;
}
