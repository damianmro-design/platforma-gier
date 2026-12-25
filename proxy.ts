import { NextRequest, NextResponse } from "next/server";
import { normalizeReferralCode, referralCookieOptions, REFERRAL_COOKIE } from "./lib/referral-capture.mjs";
import { isTvBrowser } from "./lib/tv-device.mjs";

export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ZAGADAJ_DEMO !== "1") {
    // Telewizor dostaje prosty wybór gry zamiast pełnej strony. ?wersja=pelna to wyjście awaryjne.
    if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.get("wersja") !== "pelna" && isTvBrowser(request.headers.get("user-agent"))) {
      return NextResponse.redirect(new URL("/tv", request.url));
    }
    const response = NextResponse.next();
    // Capture only on explicit landing pages, never API or static requests.
    if (process.env.ZAGRAJ_REFERRAL_CAPTURE_ENABLED === "1" &&
        request.method === "GET" &&
        ["/", "/rejestracja"].includes(request.nextUrl.pathname)) {
      const incoming = normalizeReferralCode(request.nextUrl.searchParams.get("ref"));
      const existing = normalizeReferralCode(request.cookies.get(REFERRAL_COOKIE)?.value);
      if (incoming && !existing) {
        response.cookies.set(REFERRAL_COOKIE, incoming, referralCookieOptions());
        response.headers.set("Cache-Control", "private, no-store");
      }
    }
    return response;
  }
  const path = request.nextUrl.pathname;
  if (path === "/") return NextResponse.redirect(new URL("/wiadomosci", request.url));
  if (path === "/wiadomosci" || /^\/wiadomosci\/[0-9a-f-]{36}$/i.test(path) || path === "/powiadomienia" || path === "/demo-login" || path.startsWith("/_next/static/")) return NextResponse.next();
  return new NextResponse("Niedostępne w trybie demonstracyjnym.", {status:404,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}});
}

export const config = { matcher: "/:path*" };
