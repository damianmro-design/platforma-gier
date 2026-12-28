"use client";

import { useState } from "react";

// Gry bez prowadzącego prowadzi telefon twórcy pokoju. Gdy zgaśnie albo ktoś zamknie
// kartę, po chwili zastępuje go dowolny inny telefon. Każdy czeka trochę inaczej,
// a baza pilnuje, żeby etap nie przeskoczył dwa razy.
export function useStandInDelay() {
  const [delay] = useState(() => 8000 + Math.round(Math.random() * 7000));
  return delay;
}
