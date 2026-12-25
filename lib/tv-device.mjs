// Rozpoznaje przeglądarki telewizorów i przystawek TV po ich podpisie (User-Agent).
// Część telewizorów podaje się za zwykły komputer. Dla nich zostaje adres zagraj.fun/tv.
const TV = /smart-?\s?tv|hbbtv|netcast|web0s|webos\.tv|bravia|googletv|google tv|android tv|crkey|viera|\baft[a-z0-9]+\b|\broku\b|appletv|tizen/i;

export function isTvBrowser(userAgent) {
  const value = String(userAgent ?? "");
  return TV.test(value) && !/mobile|sm-r\d/i.test(value.replace(/android tv/gi, ""));
}
