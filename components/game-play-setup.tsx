import { GrasSays } from "@/components/gras";
import { getGamePlaySetup } from "@/lib/game-play-setup";

// Co Graś mówi na stronie danej gry: prowadzi (tryb bez prowadzącego) albo komentuje.
const GRAS_LINES: Record<string, { title: string; body: string }> = {
  "pod-przykrywka": { title: "Nie macie prowadzącego? Ja poprowadzę misje.", body: "Wybierzcie „Gra bez prowadzącego”: grają wszyscy, a ja podaję polecenia na waszych telefonach." },
  "akta-nocy": { title: "Sprawę „Apartament 214” mogę poprowadzić sam.", body: "Wybierzcie „Bez prowadzącego”: wy przesłuchujecie, ja pilnuję śledztwa na telefonach." },
  "co-ludzie-powiedza": { title: "Mogę być waszym prowadzącym teleturnieju.", body: "W trybie bez prowadzącego sam przechodzę do kolejnych rund i odkrywam odpowiedzi. Gra cała ekipa." },
  "zakrecone-haslo": { title: "Wpadam z komentarzem przy każdej rundzie.", body: "Hasła zgadujecie wy, ja tylko dorzucam swoje trzy grosze." },
  "tylko-my": { title: "Kibicuję wam przy każdym pytaniu.", body: "Szczerość obowiązkowa. Wynik? Zobaczymy, jak dobrze się znacie." },
  szyfr: { title: "Podpowiem, co dzieje się w każdej fazie.", body: "Szyfru nie zdradzę, obiecuję. Łamanie kodów zostawiam wam." },
  "va-banque": { title: "Licytujcie odważnie, ja skomentuję każdą stawkę.", body: "Kto zaryzykuje, ten wygrywa. Albo przegrywa wszystko." },
};

export default function GamePlaySetup({ slug }: { slug: string }) {
  const setup = getGamePlaySetup(slug);
  if (!setup) return null;

  const rows: [string, string, string][] = [
    ["👥", "Ile osób i jak długo", `${setup.players} · ${setup.time}`],
    ["📺", "Ekran i telefony", `${setup.screen}. ${setup.phones}`],
    ["🎤", "Prowadzący", setup.host],
  ];

  return (
    <section
      id="jak-gramy"
      aria-labelledby={`game-setup-${slug}`}
      className="relative z-10 mx-auto max-w-7xl scroll-mt-24 px-5 pb-14 sm:px-8"
    >
      <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-black/20 shadow-[0_24px_80px_rgba(0,0,0,.18)] backdrop-blur-sm">
        <div className="grid gap-0 lg:grid-cols-[1fr_1fr]">
          <div className="border-b border-white/8 p-5 sm:p-7 lg:border-b-0 lg:border-r">
            <h2 id={`game-setup-${slug}`} className="text-3xl font-black tracking-[-.045em] text-white">
              Czego potrzebujecie?
            </h2>
            <dl className="mt-5 space-y-4">
              {rows.map(([icon, label, value]) => (
                <div key={label} className="flex gap-3">
                  <span className="text-2xl" aria-hidden="true">{icon}</span>
                  <div>
                    <dt className="text-xs font-black uppercase tracking-[.16em] text-zinc-400">{label}</dt>
                    <dd className="mt-1 text-[15px] font-semibold leading-6 text-zinc-100">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            {GRAS_LINES[slug] && (
              <div className="mt-6">
                <GrasSays game={slug} mood="happy" size={72} title={GRAS_LINES[slug].title}>
                  {GRAS_LINES[slug].body}
                </GrasSays>
              </div>
            )}
          </div>
          <div className="p-5 sm:p-7">
            <h2 className="text-3xl font-black tracking-[-.045em] text-white">Jak zacząć?</h2>
            <ol className="mt-5 space-y-3">
              {setup.steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-[15px] leading-6 text-zinc-200">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-500/25 text-sm font-black text-white">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
