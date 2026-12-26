// Only reopen known, non-mutating pages. Do not retain room identifiers, query
// strings, QR keys, private messages, login callbacks or any external URLs.
const SAFE_PATH = /^(?:\/|\/(?:aplikacja|contact|privacy|terms|ranking|sklep|profil(?:\/(?:historia|odznaki))?|powiadomienia|wiadomosci|zagadka|inspiracje(?:\/(?:artykul|kategoria|wieczor)\/[a-z0-9-]+|\/integracja-firmowa-wroclaw)?|gry\/[a-z0-9-]+))$/;
const EXCLUDED = /^\/(?:tv|ekran|komputer|auth|api)(?:\/|$)/;
const ROOM = /^\/(?:pilot|pokoj|gra)(?:\/|$)/;
const MAX_HISTORY = 24;
const isSafePath = path => typeof path === "string" && !/\s/.test(path) && SAFE_PATH.test(path);

export function showPwaNavigation(pathname) {
  return typeof pathname === "string" && pathname.startsWith("/") && pathname !== "/" && !EXCLUDED.test(pathname);
}

export function needsLeaveConfirmation(pathname) {
  return ROOM.test(pathname);
}

export function cleanPwaHistory(value) {
  return Array.isArray(value)
    ? value.filter(isSafePath).slice(-MAX_HISTORY)
    : [];
}

export function rememberPwaPath(history, pathname) {
  const clean = cleanPwaHistory(history);
  if (!isSafePath(pathname)) return clean;
  if (pathname === "/") return ["/"];
  const index = clean.lastIndexOf(pathname);
  if (index >= 0) return clean.slice(0, index + 1);
  return [...clean, pathname].slice(-MAX_HISTORY);
}

export function previousPwaPath(history, pathname) {
  const clean = cleanPwaHistory(history);
  const index = clean.lastIndexOf(pathname);
  return (index >= 0 ? clean[index - 1] : clean[clean.length - 1]) ?? "/";
}
