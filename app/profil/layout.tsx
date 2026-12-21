import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Twój profil | zaGRAj",
  description: "Profil gracza zaGRAj: historia gier, poziom i odznaki.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
