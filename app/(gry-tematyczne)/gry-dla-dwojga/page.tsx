import type { Metadata } from "next";
import TopicPage, { type Topic } from "@/components/topic-page";

export const dynamic = "force-dynamic";

const title = "Gry dla dwojga online na 2 telefony | zaGRAj";
const description = "Gry dla dwojga po polsku: o Was, na współpracę i na rywalizację. Bez instalowania aplikacji. Sprawdź, w co zagrać na 2 osoby dziś wieczorem.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/gry-dla-dwojga" },
  openGraph: { type: "website", title, description, url: "/gry-dla-dwojga", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const TOPIC: Topic = {
  path: "/gry-dla-dwojga", name: "Gry dla dwojga",
  h1: "Gry dla dwojga online",
  lead: "Każde z Was bierze swój telefon, jedno tworzy pokój, drugie wpisuje kod. Możecie sprawdzić, jak dobrze się znacie, zagrać w jednej drużynie albo ze sobą rywalizować.",
  facts: "2 osoby, od 20 do 60 minut, bez instalowania",
  groups: [
    {
      title: "Na dwa telefony, bez telewizora",
      text: "Do tych gier wystarczą dwa telefony z internetem. Nie potrzebujecie prowadzącego.",
      games: [
        { slug: "tylko-my", title: "Tylko My: gra o Was", text: "Jedyna z naszych gier stworzona dokładnie dla dwóch osób. Odpowiadacie na 20 pytań: raz szukacie tego samego wyboru, raz zgadujecie, co odpowie druga osoba. Punkty zbieracie razem." },
        { slug: "szyfr", title: "Szyfr: jedna drużyna, dwa ekrany", text: "Każde z Was widzi inne informacje i nie może pokazać telefonu. Trzeba opowiadać, słuchać i razem złamać kod, zanim skończy się czas." },
        { slug: "va-banque", title: "Licytacja: quiz, w którym liczy się odwaga", text: "Najpierw widzicie tylko kategorię i stawiacie punkty, a dopiero potem poznajecie pytanie. Po złej odpowiedzi pytanie może przejąć druga osoba." },
      ],
    },
    {
      title: "Gdy macie telewizor lub laptop",
      text: "Tu gra toczy się na dużym ekranie, a Wy odpowiadacie na głos.",
      games: [
        { slug: "floor-party", title: "Zasięg: pojedynek o całą mapę", text: "Wybieracie kategorie, w których czujecie się mocni, i atakujecie swoje pola. Każde z Was ma w pojedynku 45 sekund. Komu skończy się czas, ten traci teren." },
      ],
    },
  ],
  faq: [
    ["Czy trzeba instalować aplikację?", "Nie. Wszystkie gry działają w przeglądarce. Druga osoba dołącza kodem pokoju."],
    ["Od której gry zacząć?", "Od Tylko My. Trwa 20–30 minut i nie wymaga żadnej wiedzy, więc nikt nie ma przewagi."],
    ["Czy to są gry tylko dla par?", "Nie. Pytania w Tylko My są lekkie, więc zagracie też z przyjacielem albo rodzeństwem."],
    ["Czy jest gra, w której nie rywalizujemy?", "Tak. W Szyfrze i Tylko My gracie na wspólny wynik."],
  ],
  articles: ["gry-dla-par-online", "gry-na-walentynki-dla-dwojga"],
  plans: [{ href: "/inspiracje/wieczor/wieczor-tylko-we-dwoje", label: "Gotowy plan: wieczór tylko we dwoje" }],
};

export default function Page() {
  return <TopicPage topic={TOPIC} />;
}
