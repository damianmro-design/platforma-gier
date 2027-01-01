import { TV_FALLBACK_SCRIPT } from "@/lib/tv-fallback";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import GameHomeLink from "./game-home-link";
import GrasHelp from "@/components/gras-help";
import TestModeSwitcher from "./test-mode-switcher";
import RoomErrorNotice from "@/components/room-error-notice";
import WejscieZWyniku from "@/components/wejscie-z-wyniku";
import { HIDE_CODE_SCRIPT } from "@/lib/hide-room-code";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site-url";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Gry imprezowe online, quizy i teleturnieje | zaGRAj",
  description: "Gry imprezowe online po polsku. Zagraj ze znajomymi w quizy, teleturnieje i gry towarzyskie na telefonie, komputerze lub telewizorze.",
  openGraph: {
    title: "Gry imprezowe online, quizy i teleturnieje | zaGRAj",
    description: "Zagraj ze znajomymi w quizy, teleturnieje i gry towarzyskie online.",
    siteName: "zaGRAj", locale: "pl_PL", type: "website",
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "zaGRAj",
  url: `${SITE_URL}/`,
  inLanguage: "pl",
  description: "Polska platforma gier imprezowych, quizów i teleturniejów online.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <head>
        {/* Starsze telewizory: brak globalThis i komunikat zamiast pustego ekranu. Reszta braków: scripts/legacy-browsers.mjs. */}
        <script dangerouslySetInnerHTML={{ __html: TV_FALLBACK_SCRIPT }} />
        {/* Ukryty kod pokoju nie może mignąć na transmisji, zanim strona się załaduje. */}
        <script dangerouslySetInnerHTML={{ __html: HIDE_CODE_SCRIPT }} />
      </head>
      <body className={geist.variable}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, "\\u003c") }} />
        {process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1" ? <><div role="status" style={{background:"#facc15",color:"#171717",padding:"8px 16px",textAlign:"center",fontWeight:700}}>zaGADAj DEMO · wyłącznie konta testowe</div>{children}</> : <>{children}<GameHomeLink /><GrasHelp /><TestModeSwitcher /><RoomErrorNotice />{process.env.VERCEL ? <><Analytics /><WejscieZWyniku /></> : null}</>}</body>
    </html>
  );
}
