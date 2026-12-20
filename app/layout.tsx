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
  "@id": "https://zagraj.fun/#website",
  name: "zaGRAj",
  url: "https://zagraj.fun/",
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
      <body className={geist.variable}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, "\\u003c") }} />
        {children}<GameHomeLink /><TestModeSwitcher /></body>
    </html>
  );
}
