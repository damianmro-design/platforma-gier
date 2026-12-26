// Zgodność przełączników aplikacji (Vercel) z przełącznikami w bazie. Czysta funkcja, testowana osobno.
export function referralConfigWarnings(app, policy) {
  if (!policy) return ["W bazie brakuje wiersza konfiguracji programu."];
  const warnings = [];
  if (app.capture !== policy.capture_enabled) {
    warnings.push(app.capture
      ? "Strona zapisuje kody z linków, ale baza nie tworzy poleceń."
      : policy.capture_enabled ? "Baza przyjmuje polecenia, ale strona nie zapisuje kodów z linków." : "");
  }
  if (app.panel && !policy.rewards_enabled) warnings.push("Gracze widzą panel poleceń, ale nagrody są wyłączone.");
  if (!app.panel && policy.rewards_enabled) warnings.push("Nagrody są naliczane, ale gracze nie widzą panelu poleceń.");
  if (app.hostGate && !app.serverOnlyRooms) warnings.push("Blokada gier wymaga tworzenia pokojów w trybie server-only. Teraz tworzenie pokojów kończy się błędem.");
  if (app.hostGate && !policy.hosting_gate_enabled) warnings.push("Blokada gier jest włączona w aplikacji, ale wyłączona w bazie, więc nie działa.");
  if (!app.hostGate && policy.hosting_gate_enabled) warnings.push("Blokada gier jest włączona w bazie, ale aplikacja jej nie sprawdza.");
  return warnings.filter(Boolean);
}
