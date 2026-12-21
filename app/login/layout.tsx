import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zaloguj się | zaGRAj",
  description: "Zaloguj się do konta zaGRAj, aby zapisywać historię gier, XP i odznaki.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
