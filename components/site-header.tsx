import Link from "next/link";
import { DAILY_NAME } from "@/lib/daily-name";
import AccountMenu from "@/app/account-menu";
import MobileMenu from "@/components/mobile-menu";

const LINKS = [
  { href: "/#gry", label: "Gry" },
  { href: "/#jak-to-dziala", label: "Jak to działa" },
];

// Nagłówek podstron, zgodny z nagłówkiem strony głównej. Zostaje u góry przy przewijaniu.
export default function SiteHeader({ active }: { active?: "inspiracje" | "zagadka" } = {}) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#050713]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 sm:gap-y-2 sm:px-8 sm:py-4">
        <Link href="/" className="flex shrink-0 items-center" aria-label="zaGRAj, strona główna">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zagraj-logo.webp" alt="" className="h-7 w-auto shrink-0 sm:h-11" />
        </Link>
        <nav aria-label="Główne menu" className="order-last hidden w-full flex-wrap items-center gap-x-6 whitespace-nowrap text-sm font-bold text-zinc-300 sm:flex xl:order-none xl:w-auto">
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
        <div className="flex flex-nowrap items-center gap-1.5 sm:flex-wrap sm:gap-2">
          <Link href="/#dolacz" className="hidden whitespace-nowrap rounded-xl sm:inline-block border border-white/12 bg-white/[.04] px-2.5 py-2 text-xs font-black text-zinc-200 transition hover:bg-white/[.08] sm:px-4 sm:py-2.5"><span className="sm:hidden">Kod</span><span className="hidden sm:inline">Mam kod</span></Link>
          <AccountMenu />
          <MobileMenu links={[...LINKS, { href: "/inspiracje", label: "Inspiracje" }, { href: "/zagadka", label: `🔥 ${DAILY_NAME}`, accent: true }, { href: "/#dolacz", label: "🔑 Mam kod pokoju" }]} />
        </div>
      </div>
    </header>
  );
}
