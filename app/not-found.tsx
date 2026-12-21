import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nie ma takiej strony | zaGRAj",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#050713] px-5 text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_12%_0%,rgba(124,58,237,.22),transparent_32%),radial-gradient(circle_at_88%_90%,rgba(14,165,233,.16),transparent_30%)]" />
      <section className="relative z-10 w-full max-w-xl text-center">
        <Link href="/" className="inline-block" aria-label="zaGRAj – strona główna">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zagraj-logo.webp" alt="zaGRAj" className="mx-auto h-12 w-auto" />
        </Link>
        <p className="mt-10 text-[10px] font-black uppercase tracking-[.25em] text-fuchsia-300">Błąd 404</p>
        <h1 className="mt-3 text-5xl font-black leading-[.95] tracking-[-.05em] sm:text-6xl">Tej strony nie ma w grze.</h1>
        <p className="mt-5 text-base leading-7 text-zinc-400">
          Link mógł być niepełny albo strona została przeniesiona. Jeśli szukasz pokoju znajomych, wpisz kod na stronie głównej.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/#gry" className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-6 py-4 text-sm font-black transition hover:brightness-110">
            Zobacz gry
          </Link>
          <Link href="/#dolacz" className="inline-flex items-center justify-center rounded-2xl border border-white/14 bg-white/[.045] px-6 py-4 text-sm font-black text-zinc-200 transition hover:bg-white/[.08]">
            Mam kod pokoju
          </Link>
        </div>
      </section>
    </main>
  );
}
