"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import SiteHeader from "@/components/site-header";
import ChatSidebar from "./sidebar";

/**
 * Układ jak w Messengerze: na komputerze lista czatów po lewej i rozmowa po prawej,
 * na telefonie osobno lista (/wiadomosci) i rozmowa (/wiadomosci/[id]).
 */
export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inChat = pathname !== "/wiadomosci";
  // Graś odpowiada też gościom, więc jego czat nie czeka na logowanie.
  const gras = pathname === "/wiadomosci/gras";
  const [status, setStatus] = useState<"loading" | "guest" | "ready" | "error">("loading");
  const [userId, setUserId] = useState<string | null>(null);
  const signedIn = status === "ready" && Boolean(userId);
  const demo = process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1";

  useEffect(() => {
    const client = createPartyPlayAuthClient();
    let active = true;
    let generation = 0;
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (active) { generation++; const id = session?.user && !session.user.is_anonymous ? session.user.id : null; setUserId(id); setStatus(id ? "ready" : "guest"); }
    });
    const initial = generation;
    void client.auth.getUser().then(({ data, error }) => {
      if (active && generation === initial) {
        setUserId(data.user && !data.user.is_anonymous ? data.user.id : null);
        setStatus(data.user && !data.user.is_anonymous ? "ready" : error && error.name !== "AuthSessionMissingError" ? "error" : "guest");
      }
    }).catch(() => { if (active && generation === initial) { setUserId(null); setStatus("error"); } });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  if (!signedIn && !gras) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-zinc-950 px-4 text-white">
        <section className="w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-900 p-8 text-center">
          <p className="text-4xl">💬</p>
          <h1 className="mt-3 text-2xl font-black">zaGADAj</h1>
          <p className="mt-1 text-sm text-zinc-400">Czat dla graczy zaGRAj</p>
          <div className="mt-6 text-sm">
            {status === "loading" && <p className="text-zinc-400">Sprawdzamy Twoje konto…</p>}
            {status === "error" && <p className="text-amber-200">Nie udało się sprawdzić konta. Odśwież stronę.</p>}
            {status === "guest" && <><p>Zaloguj się, aby pisać ze znajomymi.</p><Link href={demo ? "/demo-login" : "/login"} className="mt-4 inline-block rounded-full bg-violet-600 px-6 py-3 font-bold">Zaloguj się</Link>{!demo && <Link href="/wiadomosci/gras" className="mt-4 block font-bold text-violet-300">Potrzebujesz pomocy? Napisz do Grasia bez konta</Link>}</>}
          </div>
          {!demo && <Link href="/" className="mt-6 inline-block text-sm text-violet-300">← Wróć do gier</Link>}
        </section>
      </main>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-zinc-950 text-white">
      {/* Na telefonie w otwartej rozmowie belka jest schowana, żeby zostało miejsce na wiadomości i klawiaturę. */}
      {!demo && <div className={(inChat ? "hidden md:block" : "") + " relative z-40 shrink-0"}><SiteHeader /></div>}
      <main className="min-h-0 flex-1 md:p-4">
      <div key={gras ? "gras" : userId} className="mx-auto flex h-full max-w-6xl overflow-hidden bg-zinc-900 md:rounded-3xl md:border md:border-white/10">
        {signedIn && <aside key={userId} className={(inChat ? "hidden md:flex" : "flex") + " w-full flex-col border-white/10 md:w-[340px] md:shrink-0 md:border-r"}>
          <ChatSidebar />
        </aside>}
        <section className={(inChat ? "flex" : "hidden md:flex") + " min-w-0 flex-1 flex-col"}>
          {children}
        </section>
      </div>
      </main>
    </div>
  );
}
