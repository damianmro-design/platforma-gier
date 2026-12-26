import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import InstallDeviceGuide from "@/components/install-device-guide";

export const metadata: Metadata = {
  title: "Zainstaluj zaGRAj na telefonie, komputerze i TV",
  description: "Bezpłatna aplikacja internetowa zaGRAj na iPhone i Android. Zagraj na komputerze lub telewizorze z instrukcją dla swojego urządzenia.",
  alternates: { canonical: "/aplikacja" },
};

const card = "scroll-mt-24 rounded-2xl border border-white/10 bg-white/[.04] p-5 sm:p-6";
const steps = "mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-200";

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
              <p className="mt-3 max-w-xl text-base leading-7 text-zinc-300">Zainstaluj platformę bezpłatnie z przeglądarki na telefonie lub komputerze, albo otwórz tryb gry na dużym ekranie.</p>
            </div>
          </div>
          <div className="mt-6"><InstallDeviceGuide /></div>
          <p className="mt-4 text-sm leading-6 text-zinc-400">Gry wymagają internetu. Korzystasz z tego samego katalogu gier i konta, ale na nowym urządzeniu możesz potrzebować ponownego logowania.</p>
        </section>

        <section aria-labelledby="install-instructions" className="space-y-4">
          <h2 id="install-instructions" className="text-2xl font-black">Zainstaluj z przeglądarki</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <article id="iphone" className={card}>
              <h3 className="text-xl font-black text-violet-200">iPhone i iPad</h3>
              <ol className={steps}>
                <li>Otwórz zagraj.fun w Safari.</li>
                <li>Wybierz Udostępnij, a następnie „Do ekranu początkowego”. Jeśli nie widzisz tej opcji, sprawdź edycję akcji udostępniania.</li>
                <li>Włącz opcję otwarcia jako aplikacja internetowa, jeśli jest dostępna, i wybierz „Dodaj”.</li>
                <li>Uruchom zaGRAj z ikony na ekranie początkowym.</li>
              </ol>
              <p className="mt-4 text-sm leading-6 text-zinc-400">Nie potrzebujesz App Store ani konta deweloperskiego.</p>
            </article>
            <article id="android" className={card}>
              <h3 className="text-xl font-black text-cyan-200">Android</h3>
              <ol className={steps}>
                <li>Otwórz zagraj.fun w Chrome.</li>
                <li>Użyj przycisku instalacji powyżej, jeśli jest dostępny. Możesz też wybrać opcję instalacji lub dodania do ekranu głównego w menu przeglądarki.</li>
                <li>Potwierdź i otwórz ikonę zaGRAj.</li>
              </ol>
              <p className="mt-4 text-sm leading-6 text-zinc-400">Nie musisz pobierać aplikacji z Google Play.</p>
            </article>
            <article id="komputer" className={`${card} sm:col-span-2`}>
              <h3 className="text-xl font-black text-violet-200">Komputer</h3>
              <ol className={steps}>
                <li>Otwórz zagraj.fun w Chrome na swoim komputerze.</li>
                <li>Użyj przycisku instalacji powyżej lub opcji instalacji strony jako aplikacji w menu Chrome (przesyłanie, zapisywanie i udostępnianie).</li>
                <li>Jeżeli instalacja nie jest dostępna, po prostu graj w przeglądarce.</li>
              </ol>
            </article>
          </div>
          <p className="text-sm leading-6 text-zinc-400">Jeśli jesteś w przeglądarce Facebooka lub Instagrama, otwórz stronę w Safari lub Chrome. Gry na osobnych domenach mogą otwierać się w przeglądarce poza aplikacją.</p>
        </section>

        <section id="telewizor" aria-labelledby="tv-instructions" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 id="tv-instructions" className="text-2xl font-black">Graj na telewizorze</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-300">Duży ekran do wspólnej gry, telefony dołączają zgodnie z zasadami wybranej gry.</p>
            </div>
            <Link href="/tv" className="shrink-0 rounded-xl border border-cyan-300/40 px-4 py-3 text-sm font-black text-cyan-100 hover:bg-cyan-300/10">Przejdź do zaGRAj TV</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <article className={card}>
              <h3 className="text-xl font-black text-cyan-200">Samsung, LG, Android TV i Google TV</h3>
              <ol className={steps}>
                <li>Otwórz przeglądarkę telewizora, jeśli jest dostępna.</li>
                <li>Wejdź na <strong className="break-all text-white">zagraj.fun/tv</strong> i wybierz grę lub wpisz kod pokoju.</li>
                <li>Postępuj zgodnie z instrukcją na ekranie.</li>
              </ol>
              <p className="mt-4 text-sm leading-6 text-zinc-400">Jeśli telewizor nie ma obsługiwanej przeglądarki, wyświetl ekran komputera podłączonego przez HDMI. Działanie zależy od modelu TV.</p>
            </article>
            <article className={card}>
              <h3 className="text-xl font-black text-violet-200">Apple TV / AirPlay</h3>
              <ol className={steps}>
                <li>Połącz iPhone’a lub iPada i Apple TV albo zgodny telewizor z tą samą siecią Wi-Fi.</li>
                <li>Otwórz zagraj.fun/tv w Safari. W centrum sterowania wybierz „Klonowanie ekranu” i swój telewizor.</li>
                <li>Wybierz grę na ekranie telefonu. Do funkcji osobnych graczy lub pilota użyj innych urządzeń, jeśli wymaga tego gra.</li>
              </ol>
              <p className="mt-4 text-sm leading-6 text-zinc-400">To wyświetlanie ekranu, nie osobna aplikacja na Apple TV. Telefon wyświetlający grę nie jest niezależnym kontrolerem.</p>
            </article>
          </div>
          <p className="text-sm leading-6 text-zinc-400">Pakiety natywne w sklepach nie są jeszcze dostępne. Nie pobieraj przypadkowych instalatorów z innych stron.</p>
        </section>
        <Link href="/" className="inline-flex text-sm font-bold text-violet-200 hover:text-white">← Wróć do gier</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
