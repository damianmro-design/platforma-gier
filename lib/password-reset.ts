/** Klucze tylko na czas tej karty przeglądarki. Adresu e-mail nie wkładamy do adresu strony. */
export const RESET_EMAIL_KEY = "zagraj_reset_email";
export const RECOVERY_KEY = "zagraj_nowe_haslo";

type AuthError = { code?: string; status?: number; message?: string };

export function resetRequestError(error: AuthError) {
  if (error.status === 429 || error.code?.includes("rate_limit")) return "Za dużo prób w krótkim czasie. Odczekaj kilka minut i spróbuj ponownie.";
  if (error.code === "validation_failed" || error.code === "email_address_invalid") return "Sprawdź, czy adres e-mail jest wpisany poprawnie.";
  return "Nie udało się wysłać wiadomości. Spróbuj za chwilę albo napisz do nas.";
}

export function newPasswordError(error: AuthError) {
  if (error.code === "same_password") return "To hasło jest takie samo jak poprzednie. Wpisz inne.";
  if (error.code === "weak_password") return "To hasło jest zbyt łatwe do odgadnięcia. Wpisz dłuższe albo mniej typowe.";
  return "Nie udało się zapisać hasła. Sprawdź internet i spróbuj ponownie.";
}

export function checkNewPassword(password: string, repeated: string) {
  if (password.length < 8) return "Hasło musi mieć co najmniej 8 znaków.";
  if (password !== repeated) return "Hasła nie są takie same.";
  return "";
}

/** Co przyszło w adresie z e-maila: kod do nowego hasła, gotowa sesja albo błąd wygasłego linku. */
export function readRecoveryLink(search: string, hash: string) {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const token = query.get("token_hash");
  return {
    token: token && query.get("type") === "recovery" ? token : null,
    session: fragment.get("type") === "recovery" && Boolean(fragment.get("access_token")),
    failed: Boolean(fragment.get("error") || query.get("error")),
  };
}
