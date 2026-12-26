import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import PwaInstallAction from "@/components/pwa-install";

export const metadata: Metadata = {
  title: "Zainstaluj aplikację zaGRAj na telefonie",
  description: "Dodaj zaGRAj do ekranu głównego na Androidzie lub iPhonie. Bez opłat, bez pobierania ze sklepu.",
  alternates: { canonical: "/aplikacja" },
};

export default function AppInstallPage() {
  return (
    <div className="min-h-screen bg-[#050713] text-white">
      <SiteHeader />
      <main className="mx-auto max-w-4xl space-y-8 px-5 py-12 sm:px-8 sm:py-16">
        <section className="rounded-[2rem] border border-violet-400/25 bg-gradient-to-br from-violet-500/15 via-[#0d1022] to-cyan-400/10 p-6 sm:p-10">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pwa/icon-192.png" width={96} height={96} alt="" className="h-20 w-20 rounded-3xl shadow-lg sm:h-24 sm:w-24" />
            <div>
              <h1 className="text-4xl font-black tracking-[-.045em] sm:text-5xl">zaGRAj zawsze pod ręką.</h1>
              <p className="mt-3 max-w-xl text-base leading-7 text-zinc-300">Dodaj bezpłatnie platformę do ekranu swojego telefonu. Bez App Store i Google Play, z tym samym kontem i katalogiem gier.</p>
            </div>
          </div>
          <div className="mt-6"><PwaInstallAction /></div>
          <p className="mt-4 text-sm leading-6 text-zinc-400">Gry wymagają internetu. Możesz zostać poproszony o ponowne zalogowanie, a gry na osobnych domenach mogą otworzyć się w przeglądarce.</p>
        </section>

        <section aria-labelledby="install-instructions" className="space-y-4">
          <h2 id="install-instructions" className="text-2xl font-black">Jak zainstalować?</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-white/10 bg-white/[.04] p-5">
              <h3 className="text-xl font-black text-violet-200">iPhone i iPad</h3>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-200">
                <li>Otwórz zagraj.fun w Safari.</li>
                <li>Wybierz Udostępnij, a następnie „Do ekranu początkowego”.</li>
                <li>Włącz opcję otwarcia jako aplikacja internetowa, jeśli jest dostępna, i wybierz „Dodaj”.</li>
              </ol>
            </article>
            <article className="rounded-2xl border border-white/10 bg-white/[.04] p-5">
              <h3 className="text-xl font-black text-cyan-200">Android</h3>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-200">
                <li>Otwórz zagraj.fun w Chrome.</li>
                <li>W menu przeglądarki wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</li>
                <li>Potwierdź i otwórz ikonę zaGRAj.</li>
              </ol>
            </article>
          </div>
          <p className="text-sm leading-6 text-zinc-400">W przeglądarce Facebooka lub Instagrama instalacja może nie działać. Otwórz stronę w Safari lub Chrome. Na komputerze możesz skorzystać z opcji instalacji w obsługiwanej przeglądarce.</p>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.04] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-black">Gracie na telewizorze?</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-300">Otwórz zagraj.fun/tv w przeglądarce TV i wybierz grę. Instalacja mobilna nie jest wymagana.</p>
          </div>
          <Link href="/tv" className="shrink-0 rounded-xl border border-cyan-300/40 px-4 py-3 text-sm font-black text-cyan-100 hover:bg-cyan-300/10">Przejdź do zaGRAj TV</Link>
        </section>
        <Link href="/" className="inline-flex text-sm font-bold text-violet-200 hover:text-white">← Wróć do gier</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
