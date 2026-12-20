"use client";

import Link from "next/link";
import Inbox from "./inbox";
import Friends from "./friends";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export default function MessagesPage() {
  const [status, setStatus] = useState<"loading" | "guest" | "ready" | "error">("loading");
  const [userId,setUserId]=useState<string|null>(null);
  const [signingOut,setSigningOut]=useState(false);
  const [signOutError,setSignOutError]=useState(false);
  const demo=process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1";
  async function signOut(){
    setSigningOut(true);setSignOutError(false);
    try {const {error}=await createPartyPlayAuthClient().auth.signOut({scope:"local"});if(error)throw error;setUserId(null);setStatus("guest");}
    catch {setSignOutError(true);} finally {setSigningOut(false);}
  }
  useEffect(() => {
    const client = createPartyPlayAuthClient();
    let active = true;
    let generation=0;
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if(active){generation++;const id=session?.user&&!session.user.is_anonymous?session.user.id:null;setUserId(id);setStatus(id?"ready":"guest");}
    });
    const initial=generation;
    void client.auth.getUser().then(({ data, error }) => {
      if(active&&generation===initial){setUserId(data.user&&!data.user.is_anonymous?data.user.id:null);setStatus(data.user && !data.user.is_anonymous ? "ready" : error && error.name !== "AuthSessionMissingError" ? "error" : "guest");}
    }).catch(() => { if (active&&generation===initial) {setUserId(null);setStatus("error");} });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <section className="mx-auto max-w-2xl rounded-3xl border border-violet-400/25 bg-zinc-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">{!demo && <Link href="/" className="text-sm text-violet-300">← Wróć do gier</Link>}<Link href="/powiadomienia" className="text-sm text-violet-300">Powiadomienia</Link>{demo && status==="ready" && <button type="button" disabled={signingOut} onClick={()=>void signOut()} className="rounded-lg border border-white/20 px-3 py-2 text-sm">{signingOut?"Wylogowywanie…":"Wyloguj konto testowe"}</button>}</div>{signOutError && <p role="alert" className="mt-2 text-red-300">Nie udało się wylogować. Spróbuj ponownie.</p>}
        <h1 className="mt-6 text-3xl font-black">zaGADAj</h1>
        <p className="mt-2 text-zinc-300">Wiadomości między graczami</p>
        <div className="mt-6 rounded-2xl border border-white/10 p-5">
          {status === "loading" && "Sprawdzamy Twoje konto…"}
          {status === "error" && "Nie udało się sprawdzić konta. Odśwież stronę."}
          {status === "guest" && <><p>Zaloguj się, aby korzystać z komunikatora.</p><Link href={process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1" ? "/demo-login" : "/login"} className="mt-4 inline-block rounded-xl bg-violet-700 px-4 py-3 font-bold">Zaloguj się</Link></>}
          {status === "ready" && userId && <div key={userId}><Inbox /><Friends /></div>}
        </div>
      </section>
    </main>
  );
}
