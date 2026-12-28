import type { Metadata } from "next";
import TopicPage, { type Topic } from "@/components/topic-page";

export const dynamic = "force-dynamic";

const title = "Gry imprezowe na telefon, bez aplikacji | zaGRAj";
const description = "Gry imprezowe na telefon dla 2–20 osób: teleturniej, blef, quiz i śledztwo. Po polsku, w przeglądarce, bez instalowania. Wybierz grę na swoją domówkę.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/gry-imprezowe-na-telefon" },
  openGraph: { type: "website", title, description, url: "/gry-imprezowe-na-telefon", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const TOPIC: Topic = {
  path: "/gry-imprezowe-na-telefon", name: "Gry imprezowe na telefon",
  h1: "Gry imprezowe na telefon",
  lead: "Jedna osoba tworzy pokój, reszta dołącza kodem i gracie. Telefon pokazuje role, pytania i głosowania, a najlepsze i tak dzieje się przy stole.",
  facts: "2–20 osób, od 20 minut do dwóch godzin, bez instalowania",
  groups: [
    {
      title: "Wystarczą same telefony",
      text: "Każdy gra na swoim telefonie. W trybie bez prowadzącego nie potrzebujecie telewizora ani osoby, która siedzi z boku.",
      games: [
        { slug: "co-ludzie-powiedza", title: "Co Wy na to? Teleturniej na dwie drużyny", text: "Zgadujecie typowe odpowiedzi, a w części rund także te, które przed chwilą podała Wasza ekipa. Szybki tryb trwa 20–30 minut, więc to dobry początek domówki." },
        { slug: "pod-przykrywka", title: "Pod Przykrywką: kto udaje, że wie?", text: "Wszyscy znają tajne hasło oprócz jednej osoby. Oszust musi odpowiadać tak, żeby nikt się nie zorientował. Po pięciu misjach głosujecie." },
        { slug: "va-banque", title: "Licytacja: quiz dla odważnych", text: "Stawiacie punkty na kategorię, zanim zobaczycie pytanie. Wiedza pomaga, ale wygrywa też ten, kto umie w porę spasować." },
        { slug: "akta-nocy", title: "Akta Nocy: śledztwo na cały wieczór", text: "Każdy dostaje postać i sekret, którego nie może zdradzić za wcześnie. Przesłuchujecie się nawzajem i na końcu wskazujecie sprawcę." },
        { slug: "szyfr", title: "Szyfr: gra w jednej drużynie", text: "Każdy widzi inny fragment informacji. Bez rozmowy nie złamiecie ani jednego kodu, więc sprawdzi się w ekipie, która nie lubi rywalizacji." },
      ],
    },
    {
      title: "Telefon i telewizor",
      text: "Do tych gier potrzebujecie wspólnego ekranu. Może to być telewizor, laptop albo projektor.",
      games: [
        { slug: "zakrecone-haslo", title: "Zakręcone Hasło: litery i koło", text: "Kręcicie kołem, odkrywacie litery i zgadujecie hasło z dużego ekranu. Wystarczy jeden telefon na całą ekipę, a prowadzący też gra." },
        { slug: "floor-party", title: "Zasięg: pojedynki na wiedzę", text: "Dwie osoby odpowiadają na głos, reszta kibicuje. Zwycięzca przejmuje pole na mapie. Dobra gra, gdy przyszło naprawdę dużo ludzi." },
      ],
    },
  ],
  faq: [
    ["Czy każdy musi mieć aplikację?", "Nie. Gry działają w przeglądarce telefonu. Wpisujecie kod pokoju na zagraj.fun albo skanujecie kod QR."],
    ["Czy trzeba kogoś, kto poprowadzi grę?", "Nie. Co Wy na to?, Pod Przykrywką i Akta Nocy mają tryb bez prowadzącego. Zakręcone Hasło, Licytacja i Szyfr w ogóle go nie wymagają."],
    ["W co zagrać w 4–6 osób?", "W Co Wy na to? albo Licytację. Jeśli wolicie działać razem, wybierzcie Szyfr."],
    ["W co zagrać w dużej grupie?", "Do 14 osób zagracie w Co Wy na to? i Pod Przykrywką. Zasięg mieści nawet 20 osób, ale potrzebuje wspólnego ekranu."],
  ],
  articles: ["gry-na-telewizor-sterowane-telefonem"],
  plans: [
    { href: "/inspiracje/wieczor/domowka-bez-ciszy-przy-stole", label: "Gotowy plan: domówka na dwie godziny" },
    { href: "/gry-dla-dwojga", label: "Jest Was tylko dwoje? Zobaczcie gry dla dwojga" },
  ],
};

export default function Page() {
  return <TopicPage topic={TOPIC} />;
}
