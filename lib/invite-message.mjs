// Treść zaproszenia. Termin i miejsce trafiają tylko do wiadomości, nigdy do adresu strony.
export function inviteText(when = "", where = "") {
  const details = [when, where].map((part) => part.trim()).filter(Boolean).join(", ");
  return `Wpadasz? Gramy!${details ? ` ${details}.` : ""} Tu są pomysły na wieczór:`;
}

export function whatsAppUrl(when, where, url) {
  return `https://wa.me/?text=${encodeURIComponent(`${inviteText(when, where)} ${url}`)}`;
}
