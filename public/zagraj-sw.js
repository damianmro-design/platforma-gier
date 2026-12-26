/* zaGRAj is an online multiplayer app. Do not cache gameplay, accounts, API
 * responses, Next.js chunks, room links or anything else in a service worker.
 * Only a plain homepage navigation gets an offline notice. */
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname !== "/" || url.search) return;

  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brak połączenia | zaGRAj</title><body style="font:18px system-ui;background:#050713;color:#fff;padding:32px"><main><h1>Brak połączenia z internetem</h1><p>zaGRAj potrzebuje internetu, żeby połączyć graczy. Po odzyskaniu połączenia spróbuj ponownie.</p><a style="color:#c4b5fd" href="/">Spróbuj ponownie</a></main></body></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  )));
});
// No cache, skipWaiting or clients.claim: do not replace active sessions.
