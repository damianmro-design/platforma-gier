import { NextRequest, NextResponse } from "next/server";
import { isTvBrowser } from "./lib/tv-device.mjs";

export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ZAGADAJ_DEMO !== "1") {
    // Telewizor dostaje prosty wybór gry zamiast pełnej strony. ?wersja=pelna to wyjście awaryjne.
    if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.get("wersja") !== "pelna" && isTvBrowser(request.headers.get("user-agent"))) {
      return NextResponse.redirect(new URL("/tv", request.url));
    }
    return NextResponse.next();
  }
  const path = request.nextUrl.pathname;
  if (path === "/") return NextResponse.redirect(new URL("/wiadomosci", request.url));
  if (path === "/wiadomosci" || /^\/wiadomosci\/[0-9a-f-]{36}$/i.test(path) || path === "/powiadomienia" || path === "/demo-login" || path.startsWith("/_next/static/")) return NextResponse.next();
  return new NextResponse("Niedostępne w trybie demonstracyjnym.", {status:404,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}});
}

// Zapytania gier i pliki strony omijają proxy: każde przejście liczy się na Vercelu jako
// osobne uruchomienie, a telefony pytają o stan gry co chwilę.
export const config = { matcher: "/((?!api/gra/|api/pokoj/|_next/static/|_next/image).*)" };
