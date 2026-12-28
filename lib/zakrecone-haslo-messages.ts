// Wspólne komunikaty błędów gry dla telefonów graczy i pilota prowadzącego.
export function zhMessageFor(error: unknown) {
  const raw = error instanceof Error ? error.message : "";

  if (raw.includes("Not your turn")) return "Teraz gra inna osoba.";
  if (raw.includes("Too early to skip")) return "Daj tej osobie jeszcze chwilę.";
  if (raw.includes("Turn already changed")) return "Kolejka już przeszła dalej.";
  if (raw.includes("Letter already used")) return "Ta litera była już użyta.";
  if (raw.includes("Choose a consonant")) return "Wybierz spółgłoskę.";
  if (raw.includes("Choose a vowel")) return "Wybierz samogłoskę.";
  if (raw.includes("Not enough points")) return "Potrzebujesz 200 pkt z tej rundy, aby kupić samogłoskę.";
  if (raw.includes("Cannot solve now")) return "Teraz nie możesz podać hasła.";
  if (raw.includes("Letter cannot be selected now")) return "Najpierw zakręć kołem.";
  if (raw.includes("Vowel cannot be bought now")) return "Samogłoskę kupujesz przed zakręceniem kołem.";
  if (raw.includes("Round is not over")) return "Ta runda jeszcze trwa.";
  if (raw.includes("Wheel is still spinning")) return "Koło jeszcze się kręci. Poczekaj na wynik.";
  if (raw.includes("No consonants left")) return "Nie ma już dostępnych spółgłosek. Spróbuj odgadnąć hasło.";

  return "Nie udało się wykonać tej akcji.";
}
