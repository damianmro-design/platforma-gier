import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Załóż konto | zaGRAj",
  description: "Załóż konto zaGRAj i zbieraj historię gier, XP i odznaki.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
