import type { Metadata } from "next";
import TopicPage, { type Topic } from "@/components/topic-page";

export const dynamic = "force-dynamic";

const title = "Gry typu Jackbox po polsku, za darmo | zaGRAj";
const description = "Szukasz gier w stylu Jackbox po polsku? Ekran na telewizorze, telefony zamiast padów i polskie pytania. Bez konsoli i instalowania aplikacji.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/gry-typu-jackbox-po-polsku" },
  openGraph: { type: "website", title, description, url: "/gry-typu-jackbox-po-polsku", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const TOPIC: Topic = {
  path: "/gry-typu-jackbox-po-polsku", name: "Gry typu Jackbox po polsku",
  h1: "Gry typu Jackbox po polsku",
  lead: "Wspólny ekran, telefony zamiast padów i ekipa na kanapie. Tak samo gracie w zaGRAj, tylko że wszystkie pytania, hasła i zasady są po polsku. Otwieracie stronę i zaczynacie.",
  facts: "Po polsku, w przeglądarce, bez konsoli i bez kupowania paczek",
  groups: [
    {
      title: "Gry na telewizor i telefony",
      text: "Na telewizorze, laptopie albo projektorze otwórzcie zagraj.fun/tv. Resztą sterujecie z telefonu.",
      games: [
        { slug: "zakrecone-haslo", title: "Zakręcone Hasło: litery i koło", text: "Kręcicie kołem, odkrywacie litery i odgadujecie hasło z dużego ekranu. Możecie też wpisać własne hasła, na przykład o osobie, która ma urodziny." },
        { slug: "floor-party", title: "Zasięg: pojedynki na wiedzę", text: "Dwie osoby odpowiadają na głos, reszta kibicuje. Kto wygra, przejmuje pole na mapie." },
      ],
    },
    {
      title: "Gry, do których wystarczą telefony",
      text: "Nie macie telewizora pod ręką? W te gry zagracie przy stole, każdy na swoim telefonie.",
      games: [
        { slug: "co-ludzie-powiedza", title: "Co Wy na to? Teleturniej na dwie drużyny", text: "Zgadujecie typowe odpowiedzi, a w części rund także te, które przed chwilą podała Wasza ekipa." },
        { slug: "pod-przykrywka", title: "Pod Przykrywką: blef i głosowanie", text: "Wszyscy znają tajne hasło oprócz jednej osoby. Musi ona odpowiadać tak, żeby nikt się nie zorientował." },
        { slug: "va-banque", title: "Licytacja: quiz dla odważnych", text: "Stawiacie punkty na kategorię, zanim zobaczycie pytanie. Wygrywa wiedza, ale też wyczucie, kiedy spasować." },
      ],
    },
  ],
  faq: [
    ["Czy Jackbox jest po polsku?", "W styczniu 2027 Jackbox wymieniał na swojej stronie pięć języków gier i polskiego wśród nich nie było. Jeśli cała ekipa dobrze zna angielski, to nadal świetna zabawa."],
    ["Czy zaGRAj jest powiązane z Jackbox Games?", "Nie. Jackbox to znak towarowy Jackbox Games. zaGRAj to osobny, polski serwis z własnymi grami. Łączy nas tylko pomysł, żeby telefon zastąpił pada."],
    ["Czym różni się zaGRAj?", "Gry są po polsku i działają w przeglądarce, więc nie kupujesz paczki ani nie potrzebujesz konsoli. Jackbox ma za to dużo więcej gier, w tym takie z rysowaniem."],
    ["Czy trzeba coś instalować?", "Nie. Gracze wpisują kod pokoju na zagraj.fun albo skanują kod QR."],
    ["Co potrzebuję, żeby zagrać na telewizorze?", "Przeglądarki w telewizorze albo laptopa podłączonego kablem HDMI. Wejdź na zagraj.fun/tv i wybierz grę."],
  ],
  articles: ["gry-na-telewizor-sterowane-telefonem"],
  plans: [
    { href: "/inspiracje/wieczor/domowka-bez-ciszy-przy-stole", label: "Gotowy plan: domówka na dwie godziny" },
    { href: "/gry-imprezowe-na-telefon", label: "Wszystkie gry imprezowe na telefon" },
  ],
};

export default function Page() {
  return <TopicPage topic={TOPIC} />;
}
