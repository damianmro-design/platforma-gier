import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ZAGADAJ_DEMO !== "1") return NextResponse.next();
  const path = request.nextUrl.pathname;
  if (path === "/") return NextResponse.redirect(new URL("/wiadomosci", request.url));
  if (path === "/wiadomosci" || /^\/wiadomosci\/[0-9a-f-]{36}$/i.test(path) || path === "/powiadomienia" || path === "/demo-login" || path.startsWith("/_next/static/")) return NextResponse.next();
  return new NextResponse("Niedostępne w trybie demonstracyjnym.", {status:404,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}});
}

export const config = { matcher: "/:path*" };
