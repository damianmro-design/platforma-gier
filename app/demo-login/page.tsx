"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export default function DemoLogin() {
  const router = useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  if(process.env.NEXT_PUBLIC_ZAGADAJ_DEMO !== "1") return <main>Tryb demonstracyjny jest niedostępny.</main>;
  return <main className="min-h-screen bg-zinc-950 text-white p-6"><form className="mx-auto max-w-md space-y-4 rounded-3xl bg-zinc-900 p-6" onSubmit={async e=>{
    e.preventDefault(); if(busy)return;setBusy(true);setError("");
    try {const {data,error}=await createPartyPlayAuthClient().auth.signInWithPassword({email:email.trim(),password});
    if(error || !data.user || data.user.is_anonymous){setError("Nie udało się zalogować na konto testowe.");return;}
    router.replace("/wiadomosci");
    }catch{setError("Nie udało się połączyć ze środowiskiem testowym.");}finally{setBusy(false);}
  }}><h1 className="text-3xl font-black">zaGADAj DEMO</h1><p>Użyj wyłącznie przydzielonego konta testowego.</p><label className="block">E-mail testowy<input className="block w-full rounded-lg bg-zinc-800 p-3" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="block">Hasło<input className="block w-full rounded-lg bg-zinc-800 p-3" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-violet-700 p-3 font-bold">{busy?"Logowanie…":"Zaloguj się"}</button></form></main>;
}
