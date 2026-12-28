// Gra i tak pobiera swój stan co chwilę. Pomoc „?” i Graś korzystają z tego samego
// wyniku zamiast pytać serwer drugi i trzeci raz.
const EVENT = "zagraj:stan-gry";

export function announceGameState(slug: string, payload: unknown) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { slug, payload } }));
}

export function onGameState(slug: string, listener: (payload: unknown) => void) {
  const handle = (event: Event) => {
    const detail = (event as CustomEvent<{ slug: string; payload: unknown }>).detail;
    if (detail?.slug === slug) listener(detail.payload);
  };
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}
