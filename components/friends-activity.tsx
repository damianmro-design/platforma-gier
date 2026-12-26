"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

type Item = { userId: string; name: string; avatar: string; type: "level" | "badge" | "daily" | "streak" | "podium"; label: string | null; amount: number; at: string };

function text(i: Item) {
  switch (i.type) {
    case "level":
      return `awansował(a) na poziom ${i.label ?? ""} 🎉`;
    case "badge":
      return "zdobył(a) nową odznakę 🏅";
    case "daily":
      return i.amount >= 15 ? "rozwiązał(a) dzisiejsze Hasełko 🔥" : "próbował(a) dziś Hasełka";
    case "streak":
      return `ma ${i.label?.replace("Seria ", "") ?? "kolejne dni"} serii w Hasełku 🔥`;
    case "podium":
      return `stanął(ęła) na podium tygodnia (${i.label?.replace("Podium tygodnia: ", "") ?? ""}) 🏆`;
  }
}

function ago(at: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  if (m < 60) return `${m} min temu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h temu`;
  const d = Math.round(h / 24);
  return d === 1 ? "wczoraj" : `${d} dni temu`;
}

export default function FriendsActivity({ limit = 20, title = "Co słychać u znajomych" }: { limit?: number; title?: string }) {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await createPartyPlayAuthClient().rpc("zagraj_friends_activity", { p_limit: limit });
        setItems(Array.isArray(data) ? (data as Item[]) : []);
      } catch {
        setItems([]);
      }
    })();
  }, [limit]);

  if (items === null) return null;

  return (
    <section className="rounded-3xl border border-white/8 bg-white/[.03] p-5" aria-label={title}>
      <h2 className="text-xs font-black uppercase tracking-[.16em] text-zinc-400">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-400">
          Na razie cisza. Gdy znajomi awansują, zdobędą odznakę albo rozwiążą Hasełko, zobaczysz to tutaj. <Link href="/wiadomosci" className="font-bold text-violet-300 underline">Dodaj znajomych</Link>
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((i, n) => (
            <li key={n} className="flex items-center gap-3 rounded-2xl bg-white/[.03] px-3 py-2.5">
              <span className="inline-flex shrink-0 overflow-hidden rounded-full"><PartyPlayAvatar id={i.avatar} size={32} /></span>
              <p className="min-w-0 flex-1 text-sm">
                <Link href={`/gracz/${encodeURIComponent(i.userId)}`} className="font-black hover:underline">{i.name}</Link> {text(i)}
              </p>
              <time className="shrink-0 text-xs text-zinc-500" dateTime={i.at}>{ago(i.at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
