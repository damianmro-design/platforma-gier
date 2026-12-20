"use client";
import {useState} from "react";
import {createPartyPlayAuthClient} from "@/lib/partyplay-auth";
import {PartyPlayAvatar} from "@/components/partyplay-avatar";
import MessagePlayerButton from "./message-player-button";
import type {ChatPlayer} from "@/lib/zagadaj-client";
export default function PlayerPreview({player}:{player:ChatPlayer}){
 const [expanded,setExpanded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState("");
 async function request(){if(busy)return;setBusy(true);setFeedback("");try{const {error}=await createPartyPlayAuthClient().rpc("zagraj_friend_action",{p_other:player.user_id,p_action:"request"});if(error)throw error;setFeedback("Sprawdź status znajomości w zakładce Znajomi.");window.dispatchEvent(new Event("zagraj-friends-changed"));}catch{setFeedback("Nie udało się wysłać zaproszenia.");}finally{setBusy(false);}}
 return <div className="rounded-xl border border-white/10 p-3">
 <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center gap-3 text-left">
 <PartyPlayAvatar id={player.avatar??"avatar-01"} size={40}/>
 <span className="min-w-0 flex-1 truncate font-bold">{player.display_name}</span>
 <span className="text-xs text-violet-300">{expanded?"Zwiń":"Pokaż profil"}</span>
 </button>
 {expanded&&<div className="mt-3 space-y-3 border-t border-white/10 pt-3"><p className="text-xs text-zinc-400">Gracz zaGRAj · Profil podstawowy</p><MessagePlayerButton playerId={player.user_id}/><button type="button" disabled={busy} onClick={()=>void request()} className="rounded-xl border border-violet-300/30 px-4 py-3 text-sm font-bold text-violet-200">{busy?"Wysyłanie…":"Dodaj do znajomych"}</button>{feedback&&<p role="status" className="text-xs text-zinc-300">{feedback}</p>}</div>}
 </div>;
}
