import type { NextConfig } from "next";
// @ts-expect-error zwykły skrypt bez opisu typów
import { addLegacySupport, legacyHashSalt } from "./scripts/legacy-browsers.mjs";

// Low-risk baseline headers. Do not restrict the microphone: Floor Party uses voice input.
// A full Content-Security-Policy needs a separate asset/third-party inventory.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
];

const noStore = [{ key: "Cache-Control", value: "private, no-store, max-age=0" }];
const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];

// The former demo target is shared with live games. Suspend all Vercel
// deployments of this feature branch until a separate target is audited.
if (process.env.VERCEL_GIT_COMMIT_REF === "feature/zagadaj" ||
    (process.env.VERCEL_ENV && process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1")) {
  throw new Error("zaGADAj deployment suspended pending isolated database review");
}
const nextConfig: NextConfig = {
  // Starsze telewizory: package.json (browserslist) + brakujące funkcje.
  outputHashSalt: legacyHashSalt,
  compiler: { runAfterProductionCompile: async ({ distDir }) => addLegacySupport(distDir) },
  // Nowe nazwy gier (stare nazwy są zastrzeżonymi znakami towarowymi innych firm).
  async redirects() {
    return [
      { source: "/gry/va-banque", destination: "/gry/licytacja", permanent: true },
      { source: "/gry/co-ludzie-powiedza", destination: "/gry/co-wy-na-to", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1" ? [...securityHeaders, ...noIndex, ...noStore] : securityHeaders },
      { source: "/zagraj-sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      { source: "/api/:path*", headers: noStore },
      { source: "/pokoj/:path*", headers: [...noStore, ...noIndex] },
      { source: "/gra/:path*", headers: [...noStore, ...noIndex] },
      ...["admin", "ekran", "pilot", "tv", "auth", "login", "rejestracja", "nie-pamietam-hasla", "nowe-haslo", "profil"].map((path) => ({
        source: `/${path}/:path*`, headers: [...noStore, ...noIndex],
      })),
    ];
  },
};

export default nextConfig;
