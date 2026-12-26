import Link from "next/link";
import { DAILY_NAME } from "@/lib/daily-name";
import AccountMenu from "@/app/account-menu";

const LINKS = [
  { href: "/#gry", label: "Gry" },
  { href: "/#jak-to-dziala", label: "Jak to działa" },
  { href: "/#wybierz", label: "Znajdź grę" },
];

// Nagłówek podstron, zgodny z nagłówkiem strony głównej. Zostaje u góry przy przewijaniu.
export default function SiteHeader({ active }: { active?: "inspiracje" | "zagadka" } = {}) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#050713]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center" aria-label="zaGRAj, strona główna">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zagraj-logo.webp" alt="" className="h-9 w-auto sm:h-11" />
        </Link>
        <nav aria-label="Główne menu" className="order-last flex w-full flex-wrap items-center gap-x-6 whitespace-nowrap text-sm font-bold text-zinc-300 xl:order-none xl:w-auto">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="py-2.5 transition hover:text-white">{link.label}</Link>
          ))}
          {active === "inspiracje" ? (
            <Link href="/inspiracje" className="py-2.5 text-white! underline! decoration-cyan-300! decoration-2! underline-offset-8" aria-current="true">Inspiracje</Link>
          ) : (
            <Link href="/inspiracje" className="py-2.5 transition hover:text-white">Inspiracje</Link>
          )}
          <Link href="/zagadka" className={active === "zagadka" ? "py-2.5 text-white! underline! decoration-orange-300! decoration-2! underline-offset-8" : "py-2.5 text-orange-200 transition hover:text-white"} aria-current={active === "zagadka" ? "true" : undefined}>🔥 {DAILY_NAME}</Link>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/#dolacz" className="whitespace-nowrap rounded-xl border border-white/12 bg-white/[.04] px-3 py-2.5 text-xs font-black text-zinc-200 transition hover:bg-white/[.08] sm:px-4">Mam kod</Link>
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
