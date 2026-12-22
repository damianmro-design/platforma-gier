import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil gracza",
  robots: { index: false, follow: false },
};

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
