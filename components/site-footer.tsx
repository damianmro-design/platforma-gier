import Link from "next/link";
import { GAME_LINKS, TOPIC_LINKS } from "@/lib/game-links";

export default function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-white/10 px-5 py-8 text-center text-sm text-zinc-400">
      <nav aria-label="Gry" className="mx-auto mb-5 flex max-w-4xl flex-wrap items-center justify-center gap-x-6">
        {[...TOPIC_LINKS, ...GAME_LINKS].map((link) => (
          <Link key={link.href} href={link.href} className="py-2.5 transition hover:text-violet-300">{link.label}</Link>
        ))}
      </nav>
      <p><span className="font-black text-zinc-200">zaGRAj</span>, gry imprezowe, 2026</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6">
        <Link href="/inspiracje" className="py-2.5 transition hover:text-violet-300">Inspiracje</Link>
        <Link href="/gracz/gras" className="py-2.5 transition hover:text-violet-300">Pomoc</Link>
        <Link href="/privacy" className="py-2.5 transition hover:text-violet-300">Polityka prywatności</Link>
        <Link href="/terms" className="py-2.5 transition hover:text-violet-300">Regulamin</Link>
        <Link href="/contact" className="py-2.5 transition hover:text-violet-300">Kontakt</Link>
      </div>
    </footer>
  );
}
