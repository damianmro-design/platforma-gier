"use client";
import type { ReactNode, CSSProperties } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { createRoom } from "@/app/room-actions";
import { startOnePhoneGame, startTvGame } from "@/app/tv/actions";

export default function ReferralHostForm({children,className,style,mode="room"}:{children:ReactNode;className?:string;style?:CSSProperties;mode?:"room"|"phone"|"tv"}) {
  async function submit(data:FormData) {
    try {
      const {data:sessionData}=await createPartyPlayAuthClient().auth.getSession();
      if(sessionData.session?.access_token) data.set("accessToken",sessionData.session.access_token);
    } catch { /* Existing ungated hosting remains available. */ }
    if(mode==="phone") await startOnePhoneGame(data);
    else if(mode==="tv") await startTvGame(data);
    else await createRoom(data);
  }
  return <form action={submit} className={className} style={style}>{children}</form>;
}
