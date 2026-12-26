// Co gracz może zrobić, gdy nie wolno mu założyć pokoju. Te komunikaty pokazuje pasek na każdej stronie.
export function roomErrorAction(error: string | null | undefined): { href: string; label: string } | null {
  switch (error) {
    case "game-locked": return { href: "/profil/polecenia", label: "Zaproś i odblokuj" };
    case "guest-limit": return { href: "/rejestracja", label: "Załóż konto" };
    case "login-required": return { href: "/login", label: "Zaloguj się" };
    default: return null;
  }
}

// Komunikaty dla parametru ?roomError=..., który ustawiają akcje createRoom i joinRoom.
export function roomErrorMessage(error: string | null | undefined, code?: string | null): string | null {
  switch (error) {
    case "invalid-code":
      return "Wpisz poprawny kod pokoju (4 lub 6 znaków).";
    case "not-found":
      return `Nie znaleźliśmy pokoju ${code ? `„${code}”` : "o takim kodzie"}. Sprawdź kod albo poproś o nowy link. Pokoje wygasają po 12 godzinach.`;
    case "lookup-failed":
      return "Nie udało się sprawdzić kodu. Spróbuj ponownie za chwilę.";
    case "game-locked":
      return "Masz już wybrane swoje darmowe gry. Zaproś znajomego, aby odblokować kolejną. Nadal możesz dołączyć do gry znajomego.";
    case "guest-limit":
      return "To już wszystkie gry bez konta. Załóż darmowe konto, wybierz swoje gry i graj w nie bez limitu.";
    case "login-required":
      return "Sesja wygasła albo adres e-mail nie jest potwierdzony. Zaloguj się ponownie, aby rozpocząć grę.";
    case "access-unavailable":
      return "Nie udało się sprawdzić dostępu do gry. Spróbuj ponownie za chwilę.";
    case "create-failed":
      return "Nie udało się utworzyć pokoju. Spróbuj ponownie za chwilę.";
    case "unsupported-game":
      return "Tej gry nie da się jeszcze uruchomić z platformy.";
    default:
      return null;
  }
}
