import { createRoom } from "@/app/room-actions";

/** Gry, które da się przejść samym klikaniem i pisaniem, więc każdy może być w innym miejscu. */
export default function PlayRemotely({ slug, who, className = "" }: { slug: "va-banque" | "tylko-my" | "zakrecone-haslo"; who: string; className?: string }) {
  return (
    <form action={createRoom} className={`max-w-2xl rounded-2xl border border-emerald-300/25 bg-emerald-300/[.06] p-4 sm:flex sm:items-center sm:gap-5 ${className}`}>
      <input type="hidden" name="gameSlug" value={slug} />
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-black text-white">Możecie grać na odległość</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-300">{who} Bez kamery i rozmowy. Wyślij link albo zaproś znajomych z zaGRAj.</p>
      </div>
      <button type="submit" className="mt-3 min-h-12 w-full shrink-0 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#06281b] transition hover:bg-emerald-200 sm:mt-0 sm:w-auto">
        Gramy na odległość →
      </button>
    </form>
  );
}
