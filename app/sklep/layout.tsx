import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sklep | zaGRAj",
  robots: { index: false, follow: false },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
