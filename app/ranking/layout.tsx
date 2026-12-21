import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ranking graczy | zaGRAj",
  description: "Ranking graczy zaGRAj: poziomy, XP i najlepsze wyniki.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
