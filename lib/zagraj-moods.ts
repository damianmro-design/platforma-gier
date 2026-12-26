export const ZAGRAJ_MOODS = [
  { id: "show", icon: "😎", label: "Gotowy na teleturniej" },
  { id: "team", icon: "🙋", label: "Szukam ekipy" },
  { id: "win", icon: "🏆", label: "W formie" },
  { id: "bluff", icon: "🤫", label: "Blefuję" },
  { id: "chill", icon: "😌", label: "Na luzie" },
  { id: "party", icon: "🎉", label: "Imprezowo" },
  { id: "think", icon: "🧠", label: "Główkuję" },
  { id: "afk", icon: "💤", label: "Zaraz wracam" },
] as const;

export type ZagrajMoodId = (typeof ZAGRAJ_MOODS)[number]["id"];

/** Poziom, od którego gracz może wpisać własny nastrój. Ten sam próg sprawdza baza. */
export const CUSTOM_MOOD_LEVEL = 5;
export const CUSTOM_MOOD_MAX = 40;
export const ABOUT_MAX = 300;

export function moodText(preset: string | null | undefined, custom: string | null | undefined) {
  const base = ZAGRAJ_MOODS.find((mood) => mood.id === preset);
  if (custom) return { icon: base?.icon ?? "💬", label: custom };
  return base ? { icon: base.icon, label: base.label } : null;
}

const CONTACT_PATTERN =
  /(https?:\/\/|www\.|\.(pl|com|net|org|eu|io|gg|me|tv)(\W|$)|@|discord|snapchat|snap:|insta|tiktok|whatsapp|telegram|messenger|[0-9][0-9 .-]{6,}[0-9])/i;

/** Ta sama reguła co w bazie: bez linków, e-maili, komunikatorów i numerów telefonów. */
export function hasContactInfo(text: string) {
  return CONTACT_PATTERN.test(text);
}

export function profileSaveErrorMessage(message: string) {
  if (message.includes("MOOD_LEVEL")) return `Własny nastrój odblokujesz na poziomie ${CUSTOM_MOOD_LEVEL}.`;
  if (message.includes("PROFILE_RUDE")) return "Usuń wulgarne lub obraźliwe słowa.";
  if (message.includes("PROFILE_CONTACT")) return "Usuń linki, adresy e-mail, nazwy komunikatorów i numery telefonów.";
  if (message.includes("RATE_LIMIT")) return "Zapisujesz zbyt często. Spróbuj za chwilę.";
  if (message.includes("TOO_LONG")) return "Tekst jest za długi.";
  return "Nie udało się zapisać profilu. Spróbuj ponownie.";
}
