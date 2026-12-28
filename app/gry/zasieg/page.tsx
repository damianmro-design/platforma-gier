import type { Metadata } from "next";
import PartnerGamePage, { type PartnerGame } from "@/components/partner-game-page";

export const dynamic = "force-dynamic";

const title = "Zasięg – gra quizowa na telewizor | zaGRAj";
const description = "Quiz imprezowy dla 2–20 osób na jednym ekranie. Pojedynki na wiedzę, 45 sekund na gracza i mapa do przejęcia. Zobacz zasady i zagraj.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/gry/zasieg" },
  openGraph: { type: "website", title, description, url: "/gry/zasieg", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const GAME: PartnerGame = {
  slug: "floor-party", path: "/gry/zasieg", name: "Zasięg",
  tagline: "quiz imprezowy na telewizor lub laptop",
  lead: "Każdy broni swojej kategorii i próbuje zabrać pole sąsiadowi. Dwie osoby odpowiadają na głos, zegar tyka, a reszta pokoju kibicuje.",
  facts: "2–20 osób, 25–60 minut, jeden wspólny ekran",
  playHref: "https://zasieg.zagraj.fun",
  image: "/game-art/zasieg.svg", imageWidth: 800, imageHeight: 450,
  steps: [
    ["Wybierz kategorię", "Dostajesz pole na mapie i temat, w którym czujesz się mocno. Będziesz go bronić."],
    ["Zaatakuj sąsiada", "Gra losuje, kto zaczyna. Wskazujesz sąsiednie pole, a pytania są z kategorii obrońcy."],
    ["Wygraj pojedynek", "Odpowiadacie na zmianę. Każdy ma 45 sekund, a dobra odpowiedź zatrzymuje Twój zegar i uruchamia zegar rywala."],
    ["Przejmij mapę", "Komu skończy się czas, ten oddaje swoje pola. Wygrywa ostatnia osoba na mapie."],
  ],
  needs: ["Telewizor lub laptop, który widzą wszyscy", "Mikrofon, jeśli gracie bez prowadzącego. Może nim być jeden telefon", "Imiona graczy do wpisania na początku"],
  faq: [
    ["Czy potrzebny jest prowadzący?", "Nie. Bez prowadzącego odpowiedzi rozpoznaje mikrofon. Możecie też wybrać osobę, która sama ocenia odpowiedzi."],
    ["Co, jeśli nie znam odpowiedzi?", "Powiedz „dalej”. Zobaczycie poprawną odpowiedź i po 3 sekundach dostaniesz nowe pytanie, ale Twój czas nadal leci."],
    ["Czy pytania są tylko tekstowe?", "Nie. Możecie wybrać zdjęcia, pytania tekstowe albo jedno i drugie."],
  ],
  extra: { href: "/inspiracje/wieczor/duza-ekipa-szybki-start", label: "Gotowy plan: duża ekipa, szybki start" },
};

export default function Page() {
  return <PartnerGamePage game={GAME} />;
}
