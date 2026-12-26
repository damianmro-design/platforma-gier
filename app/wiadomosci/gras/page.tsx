import type { Metadata } from "next";
import Link from "next/link";
import GrasAvatar from "@/components/gras-avatar";
import GrasChat from "@/components/gras-chat";

export const metadata: Metadata = {
  title: "Zapytaj Grasia | zaGRAj",
  description: "Graś pomaga w zasadach gier, dołączaniu do pokoju i problemach w trakcie gry.",
};

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value.slice(0, 200) : null);

/** Czat z Grasiem. Działa też bez konta, bo z kłopotem przychodzą często goście. */
export default async function GrasChatPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-white/10 px-2 py-2 sm:px-4">
        <Link href="/wiadomosci" aria-label="Wróć do listy czatów" className="grid h-11 w-11 place-items-center rounded-full text-lg text-violet-300 hover:bg-white/10 md:hidden">←</Link>
        <Link href="/gracz/gras" title="Zobacz profil Grasia" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-1 pr-2 hover:bg-white/5">
          <GrasAvatar size={44} />
          <span className="min-w-0">
            <strong className="block text-base font-black">Graś</strong>
            <span className="flex items-center gap-1.5 text-xs text-emerald-300"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />Zawsze na miejscu</span>
          </span>
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-sm font-bold hover:bg-white/15">Do gier</Link>
      </header>
      <GrasChat game={one(params.gra)} ask={one(params.pytanie)} />
    </div>
  );
}
