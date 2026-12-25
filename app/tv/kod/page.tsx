import type { Metadata } from "next";
import { Stage } from "@/components/tv/stage";
import CodePad from "./code-pad";

export const metadata: Metadata = { title: "Kod gry | zaGRAj na telewizorze" };

const ERRORS: Record<string, string> = {
  kod: "Nie ma gry z takim kodem. Sprawdź go na telefonie i zostaw tam grę otwartą.",
  polaczenie: "Brak połączenia. Spróbuj jeszcze raz.",
  telewizor: "Kodem włączysz na razie tylko Zakręcone Hasło. Inne gry wybierz kafelkiem i zeskanuj QR.",
};

export default async function TvCodePage({ searchParams }: { searchParams: Promise<{ blad?: string }> }) {
  const { blad } = await searchParams;
  return <Stage><CodePad error={ERRORS[blad ?? ""] ?? ""} /></Stage>;
}
