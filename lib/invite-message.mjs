// Treść zaproszenia. Termin i miejsce trafiają tylko do wiadomości, nigdy do adresu strony.
export function inviteText(when = "", where = "", intro = "Tu są pomysły na wieczór:", opening = "Wpadasz? Gramy!") {
  const details = [when, where].map((part) => part.trim()).filter(Boolean).join(", ");
  return `${opening}${details ? ` ${details}.` : ""} ${intro}`;
}

export function whatsAppUrl(when, where, url, intro, opening) {
  return `https://wa.me/?text=${encodeURIComponent(`${inviteText(when, where, intro, opening)} ${url}`)}`;
}
