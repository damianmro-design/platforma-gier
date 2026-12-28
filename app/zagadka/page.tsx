import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import ZagadkaClient from "./zagadka-client";

export const metadata: Metadata = {
  title: "Hasełko – codzienne hasło do odgadnięcia | zaGRAj",
  description: "Hasełko: codziennie nowe hasło do odgadnięcia. 5 serduszek, kategoria i litery. Zbieraj serię dni, zdobywaj żetony i porównaj wynik ze znajomymi.",
  alternates: { canonical: "/zagadka" },
};

export default function ZagadkaPage() {
  return (
    <main className="min-h-screen bg-[#050713] text-white">
      <SiteHeader active="zagadka" />
      <ZagadkaClient />
    </main>
  );
}
