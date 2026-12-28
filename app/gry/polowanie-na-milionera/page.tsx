import type { Metadata } from "next";
import PartnerGamePage, { type PartnerGame } from "@/components/partner-game-page";
import { COMPANY_EVENT_IMAGE, COMPANY_EVENT_PATH } from "@/lib/company-event";

export const dynamic = "force-dynamic";

const title = "Polowanie na Milionera – gra z tajnymi rolami | zaGRAj";
const description = "Gra imprezowa w stylu reality show dla 6–14 osób. Tajne role, zadania, blef i głosowania. Sprawdź zasady Polowania na Milionera i zagraj.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/gry/polowanie-na-milionera" },
  openGraph: { type: "website", title, description, url: "/gry/polowanie-na-milionera", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const GAME: PartnerGame = {
  slug: "polowanie-na-milionera", path: "/gry/polowanie-na-milionera", name: "Polowanie na Milionera",
  tagline: "gra z tajnymi rolami na cały wieczór",
  lead: "Jedna osoba ukrywa milion, reszta próbuje ją znaleźć. Po drodze są zadania, wskazówki, którym nie zawsze warto wierzyć, i głosowania.",
  facts: "6–14 osób, 60–120 minut, telefon dla każdego",
  playHref: "https://polowanienamilionera.pl",
  image: COMPANY_EVENT_IMAGE, imageWidth: 1253, imageHeight: 700,
  steps: [
    ["Poznaj swoją rolę", "Telefon pokazuje, czy jesteś Milionerem, czy Łowcą. Nikt inny tego nie widzi."],
    ["Zawalczcie o wskazówkę", "Drużyny wykonują zadanie. Zwycięzcy decydują, kto pozna wskazówkę, a ta osoba może powiedzieć prawdę albo skłamać."],
    ["Zagłosujcie", "Rozmawiacie i eliminujecie jedną osobę. Jeśli odpadnie Milioner, milion potajemnie przechodzi na kogoś innego."],
    ["Dotrwaj do finału", "Zostają trzy osoby. Wygrywa ta, która na końcu ma milion."],
  ],
  needs: ["Telefon z internetem dla każdego gracza", "Telewizor lub laptop albo osoba, która poprowadzi grę na żywo", "Miejsce, w którym wszyscy usiądą razem", "Kilka kartek i długopisów"],
  faq: [
    ["Czy można wygrać prawdziwy milion?", "Nie, milion jest częścią fabuły."],
    ["Czy potrzebny jest prowadzący?", "Nie. Grę może poprowadzić wspólny ekran. Jeśli wolicie, zrobi to jedna osoba na żywo."],
    ["Czy trzeba zakładać konto?", "Nie, możecie zagrać jako goście. Konto zachowuje odznaki, punkty i miejsce w rankingu."],
  ],
  extra: { href: COMPANY_EVENT_PATH, label: "Integracja firmowa we Wrocławiu z prowadzącym na żywo" },
};

export default function Page() {
  return <PartnerGamePage game={GAME} />;
}
