"use client";

import { useEffect } from "react";
import { pageview } from "@vercel/analytics";

/** Liczy wejścia z linku pod obrazkiem z wynikiem. Darmowy plan nie ma własnych zdarzeń, więc zapisujemy odsłonę. */
export default function WejscieZWyniku() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("od") !== "wynik") return;
    const path = `/wynik-wejscie${url.pathname}`;
    pageview({ route: path, path });
    // Odświeżenie strony albo skopiowany adres nie liczą się drugi raz.
    url.searchParams.delete("od");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);
  return null;
}
