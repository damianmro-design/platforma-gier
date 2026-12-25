"use client";
import type { ReactNode } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { createRoom } from "@/app/room-actions";

export default function ReferralHostForm({children,className}:{children:ReactNode;className?:string}) {
  async function submit(data:FormData) {
    try {
      const {data:sessionData}=await createPartyPlayAuthClient().auth.getSession();
      if(sessionData.session?.access_token) data.set("accessToken",sessionData.session.access_token);
    } catch { /* Existing ungated hosting remains available. */ }
    await createRoom(data);
  }
  return <form action={submit} className={className}>{children}</form>;
}
