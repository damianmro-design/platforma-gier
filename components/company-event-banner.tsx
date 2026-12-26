import Link from "next/link";
import { COMPANY_EVENT_IMAGE, COMPANY_EVENT_PATH } from "@/lib/company-event";

export default function CompanyEventBanner() {
  return (
    <section aria-labelledby="dla-firm" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:pb-24">
      <div className="grid overflow-hidden rounded-[1.75rem] border border-amber-300/30 bg-[#0d0a06] md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" src={COMPANY_EVENT_IMAGE} alt="" width={1253} height={700} className="h-56 w-full object-cover sm:h-72 md:h-full" />
        <div className="self-center p-6 sm:p-10">
          <h2 id="dla-firm" className="text-3xl font-black leading-none tracking-tighter sm:text-4xl">Impreza integracyjna w firmie?</h2>
          <p className="mt-4 leading-relaxed text-slate-200">Polowanie na Milionera z prowadzącym na żywo, u Was we Wrocławiu. Dla 6–14 osób.</p>
          <Link href={COMPANY_EVENT_PATH} className="mt-6 inline-block rounded-2xl bg-[#fbd84c] px-6 py-3.5 font-black! text-[#14110a]! transition hover:bg-[#ffe780]">Zobacz pomysł dla firm</Link>
        </div>
      </div>
    </section>
  );
}
