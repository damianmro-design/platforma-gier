"use client";

import { useEffect, useState } from "react";
import { HIDE_CODE_ATTRIBUTE, HIDE_CODE_KEY } from "@/lib/hide-room-code";

/** Przełącznik dla osób, które pokazują ekran na transmisji. Elementy do ukrycia mają klasę „kod-pokoju”. */
export default function HideCodeToggle({ className = "" }: { className?: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Stan ustawił już skrypt w <head>, tu tylko go odczytujemy.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHidden(document.documentElement.hasAttribute(HIDE_CODE_ATTRIBUTE));
  }, []);

  function toggle() {
    const next = !hidden;
    if (next) document.documentElement.setAttribute(HIDE_CODE_ATTRIBUTE, "1");
    else document.documentElement.removeAttribute(HIDE_CODE_ATTRIBUTE);
    try {
      if (next) window.localStorage.setItem(HIDE_CODE_KEY, "1");
      else window.localStorage.removeItem(HIDE_CODE_KEY);
    } catch { /* tryb prywatny: działa do zamknięcia strony */ }
    setHidden(next);
  }

  return (
    <button type="button" aria-pressed={hidden} onClick={toggle} className={className}>
      {hidden ? "Pokaż kod" : "Ukryj kod"}
    </button>
  );
}
