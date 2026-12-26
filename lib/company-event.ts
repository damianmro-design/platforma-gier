// Integracja firmowa z Polowaniem na Milionera. Ceny celowo nie ma na stronie: oferta idzie mailem.
export const COMPANY_EVENT_PATH = "/inspiracje/integracja-firmowa-wroclaw";
export const COMPANY_EVENT_IMAGE = "/game-art/polowanie-na-milionera-integracja.webp";
export const COMPANY_EVENT_EMAIL = "hej@zagraj.fun";

const subject = "Integracja firmowa: Polowanie na Milionera";
const body = "Dzień dobry,\r\n\r\nproszę o ofertę gry Polowanie na Milionera dla naszej firmy.\r\n\r\nFirma:\r\nPlanowany termin:\r\nLiczba osób (6–14):\r\nMiejsce we Wrocławiu:\r\n";
export const COMPANY_EVENT_MAILTO = `mailto:${COMPANY_EVENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
