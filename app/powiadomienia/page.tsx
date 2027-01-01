"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import FriendsActivity from "@/components/friends-activity";
import NotificationsFeed from "@/components/notifications-feed";
import SiteHeader from "@/components/site-header";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import NotificationPreferences from "./preferences";

export default function Notifications() {
  const [user, setUser] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const client = createPartyPlayAuthClient();
    let active = true;
    let seq = 0;
    const apply = (u: { id: string; is_anonymous?: boolean } | null) => { if (active) setUser(u && !u.is_anonymous ? u.id : null); };
    const { data: { subscription } } = client.auth.onAuthStateChange((_e, s) => { seq++; apply(s?.user ?? null); });
    const initial = seq;
    void client.auth.getUser().then(({ data }) => { if (seq === initial) apply(data.user); }).catch(() => { if (seq === initial) apply(null); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  return (
    <div className="min-h-screen bg-[#050713] text-white">
      <SiteHeader />
      <main className="mx-auto max-w-2xl space-y-4 p-5">
        <h1 className="text-2xl font-black">Powiadomienia</h1>
        {user === undefined ? (
          <p className="text-zinc-400">Ładowanie…</p>
        ) : !user ? (
          <Link href="/login?next=/powiadomienia" className="inline-block rounded-xl bg-violet-600 px-5 py-3 text-sm font-black">Zaloguj się</Link>
        ) : (
          <>
            <section aria-label="Lista powiadomień" className="rounded-3xl border border-white/8 bg-white/[.03] p-2"><NotificationsFeed key={user} user={user} older /></section>
            <FriendsActivity />
            <NotificationPreferences key={user} user={user} />
          </>
        )}
      </main>
    </div>
  );
}
