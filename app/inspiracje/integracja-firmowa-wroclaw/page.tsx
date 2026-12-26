import type { Metadata } from "next";
import Link from "next/link";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import { COMPANY_EVENT_EMAIL, COMPANY_EVENT_IMAGE, COMPANY_EVENT_MAILTO, COMPANY_EVENT_PATH } from "@/lib/company-event";

const title = "Impreza integracyjna dla firm, Wrocław: gra | zaGRAj";
const description = "Pomysł na integrację firmową we Wrocławiu: Polowanie na Milionera z prowadzącym na żywo, u Was w firmie. Dla 6–14 osób. Napisz po ofertę.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: COMPANY_EVENT_PATH },
  openGraph: { type: "website", title, description, url: COMPANY_EVENT_PATH, locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const STEPS = [
  ["Każdy dostaje tajną rolę", "Telefon pokazuje, kto jest Milionerem, a kto Łowcą. Nikt inny tego nie widzi."],
  ["Drużyny walczą o wskazówkę", "Quizy, kalambury, budowanie wieży z tego, co jest w sali. Zwycięzcy decydują, kto pozna wskazówkę, a ta osoba może powiedzieć prawdę albo skłamać."],
  ["Grupa głosuje", "Rozmawiacie, podejrzewacie i wskazujecie jedną osobę. Jeśli odpadnie Milioner, milion potajemnie przechodzi na kogoś innego i polowanie trwa dalej."],
  ["Finał z kopertami", "Zostają trzy osoby. Wygrywa ta, która na końcu ma milion. Kto odpadł wcześniej, ogląda finał z widowni."],
];
const NEEDS = ["Sala, w której wszyscy usiądą razem", "Trochę miejsca na zadania ruchowe", "Telefon z internetem dla każdego", "Kilka kartek i długopisów"];

export default function CompanyEventPage() {
  return (
    <main className="overflow-x-clip">
      <section className="bg-[#fbd84c] text-[#14110a]">
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8 lg:pb-16">
          <InspirationBreadcrumbs items={[{ name: "zaGRAj", href: "/" }, { name: "Inspiracje", href: "/inspiracje" }, { name: "Integracja firmowa", href: COMPANY_EVENT_PATH }]} />
          <div className="mt-8 grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
            <div className="min-w-0">
              <h1 className="text-balance text-5xl font-black leading-[.95] tracking-[-.06em] sm:text-6xl xl:text-7xl">Integracja, na której ktoś ukrywa milion</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed">Pomysł na imprezę firmową we Wrocławiu. Prowadzący przyjeżdża do Was z grą Polowanie na Milionera, tłumaczy zasady i prowadzi całą rozgrywkę na żywo.</p>
              <p className="mt-3 font-bold">6–14 osób, 60–120 minut</p>
              <a href={COMPANY_EVENT_MAILTO} className="mt-6 inline-block rounded-2xl bg-[#14110a] px-6 py-3.5 font-black! text-white! transition hover:opacity-85">Napisz po ofertę</a>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={COMPANY_EVENT_IMAGE} alt="Polowanie na Milionera" width={1253} height={700} className="h-auto w-full rounded-[1.75rem]" />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-14 sm:px-8 lg:grid-cols-[1.7fr_1fr] lg:gap-20 lg:py-20">
        <section className="min-w-0">
          <h2 className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Jak to wygląda</h2>
          <ol className="mt-10 space-y-9">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)]">
                <span aria-hidden="true" className="text-4xl font-black leading-none tracking-tighter text-[#fbd84c]">{i + 1}</span>
                <div>
                  <h3 className="text-2xl font-black leading-tight tracking-tight">{name}</h3>
                  <p className="mt-2 max-w-2xl leading-relaxed text-slate-200">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="min-w-0">
          <h2 className="text-3xl font-black leading-tight tracking-tight">Co przygotowujecie</h2>
          <ul className="mt-5">
            {NEEDS.map((need) => <li key={need} className="border-t border-white/15 py-3.5 text-slate-200">{need}</li>)}
          </ul>
          <p className="mt-6 leading-relaxed text-slate-300">Milion jest częścią fabuły. Jeśli chcecie, możecie ufundować zwycięzcy własną nagrodę.</p>
        </section>
      </div>

      <section className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
        <div className="rounded-[1.75rem] border border-amber-300/30 bg-[#0d0a06] p-6 sm:p-10">
          <h2 className="text-3xl font-black leading-none tracking-tighter sm:text-4xl">Chcecie poznać szczegóły i ofertę?</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-slate-200">Napiszcie, podając termin, liczbę osób i miejsce we Wrocławiu. W odpowiedzi dostaniecie ofertę z ceną.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={COMPANY_EVENT_MAILTO} className="rounded-2xl bg-[#fbd84c] px-6 py-3.5 font-black! text-[#14110a]! transition hover:bg-[#ffe780]">Napisz po ofertę</a>
            <p className="select-all font-bold">{COMPANY_EVENT_EMAIL}</p>
          </div>
        </div>
        <Link href="/inspiracje" className="mt-8 inline-block py-2 font-bold! underline! decoration-cyan-300! underline-offset-4">Wszystkie pomysły</Link>
      </section>
    </main>
  );
}
