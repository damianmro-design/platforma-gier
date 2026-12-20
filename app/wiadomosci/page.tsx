"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export default function MessagesPage() {
  const [status, setStatus] = useState<"loading" | "guest" | "ready" | "error">("loading");
  useEffect(() => {
    const client = createPartyPlayAuthClient();
    let active = true;
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setStatus(session?.user && !session.user.is_anonymous ? "ready" : "guest");
    });
    void client.auth.getUser().then(({ data, error }) => {
      if (active) setStatus(data.user && !data.user.is_anonymous ? "ready" : error && error.name !== "AuthSessionMissingError" ? "error" : "guest");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <section className="mx-auto max-w-2xl rounded-3xl border border-violet-400/25 bg-zinc-900 p-6">
        <Link href="/" className="text-sm text-violet-300">← Wróć do gier</Link>
        <h1 className="mt-6 text-3xl font-black">zaGADAj</h1>
        <p className="mt-2 text-zinc-300">Wiadomości między graczami</p>
        <div className="mt-6 rounded-2xl border border-white/10 p-5" role="status">
          {status === "loading" && "Sprawdzamy Twoje konto…"}
          {status === "error" && "Nie udało się sprawdzić konta. Odśwież stronę."}
          {status === "guest" && <><p>Zaloguj się, aby korzystać z komunikatora.</p><Link href="/login" className="mt-4 inline-block rounded-xl bg-violet-700 px-4 py-3 font-bold">Zaloguj się</Link></>}
          {status === "ready" && <><h2 className="font-bold">Komunikator w przygotowaniu</h2><p className="mt-2 text-sm text-zinc-300">Wysyłanie wiadomości nie jest jeszcze dostępne. Ten ekran jest częścią wersji deweloperskiej.</p></>}
        </div>
      </section>
    </main>
  );
}
