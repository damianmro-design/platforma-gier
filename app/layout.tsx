import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import GameHomeLink from "./game-home-link";
import TestModeSwitcher from "./test-mode-switcher";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://zagraj.fun"),
  title: "zaGRAj — gry imprezowe",
  description:
    "Nowoczesna platforma z grami imprezowymi, teleturniejami i grami społecznymi dla znajomych.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body className={geist.variable}>{process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1" ? <><div role="status" style={{background:"#facc15",color:"#171717",padding:"8px 16px",textAlign:"center",fontWeight:700}}>zaGADAj DEMO · wyłącznie konta testowe</div>{children}</> : <>{children}<GameHomeLink /><TestModeSwitcher /></>}</body>
    </html>
  );
}
