"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {openChat} from "@/lib/zagadaj-client";
export default function MessagePlayerButton({playerId,compact=false}:{playerId:string;compact?:boolean}){
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function open(){
  if(busy)return;
  setBusy(true);setError("");
  try{
   const {data}=await createPartyPlayAuthClient().auth.getUser();
   if(!data.user||data.user.is_anonymous){router.push("/login");return;}
   if(data.user.id===playerId){setError("Nie możesz rozpocząć rozmowy z samym sobą.");return;}
   const id=await openChat(playerId);
   router.push("/wiadomosci/"+encodeURIComponent(id));
  }catch{setError("Nie można rozpocząć rozmowy z tym graczem.");}finally{setBusy(false);}
 }
 return <div><button type="button" disabled={busy} onClick={()=>void open()} className={(compact?"rounded-full px-3 py-1.5 text-sm":"rounded-full px-4 py-2.5")+" bg-violet-600 font-bold text-white disabled:opacity-50"}>{busy?"Otwieranie…":compact?"💬 Napisz":"💬 Napisz wiadomość"}</button>{error&&<p role="status" className="mt-2 text-sm text-amber-200">{error}</p>}</div>;
}
