// Zasady pokazywane na stronie gry i w poczekalni. Osobno dla każdej sprawy,
// żeby nikt nie czytał o trybie, w który akurat nie gra.
export type AktaNocyRules = {
  title: string;
  who: string;
  time: string;
  need: string;
  steps: string[];
  win: string;
};

export const APARTAMENT_214_RULES: AktaNocyRules = {
  title: "Apartament 214",
  who: "5–12 graczy i 1 prowadzący, który nie gra",
  time: "75–105 min",
  need: "Telefon dla każdego gracza. Dla prowadzącego laptop lub telewizor, na który patrzą wszyscy",
  steps: [
    "Każdy dostaje na telefon swoją postać i jej sekret. Nie pokazuj nikomu ekranu.",
    "Jedna osoba jest sprawcą. Każdy może przemilczeć swój sekret albo skłamać, żeby go ukryć. Nikt nie wymyśla faktów, których nie ma w jego aktach.",
    "Po kolei mówicie, gdzie byliście tej nocy. Potem odkrywacie dowody i zadajecie sobie pytania.",
    "Na końcu każdy w tajemnicy wskazuje sprawcę, motyw i najważniejszy dowód.",
  ],
  win: "Grupa wygrywa, jeśli sprawcę wskaże więcej niż połowa pozostałych graczy. W innym razie wygrywa sprawca.",
};

export const OSTATNI_KURS_RULES: AktaNocyRules = {
  title: "Ostatni Kurs",
  who: "5–12 graczy, z prowadzącym albo bez",
  time: "85–115 min",
  need: "Telefon dla każdego gracza. Wspólny ekran przydaje się tylko w trybie z prowadzącym",
  steps: [
    "Każdy dostaje na telefon swoją postać i jej sekret. Nie pokazuj nikomu ekranu.",
    "Jedna osoba jest sprawcą. Każdy może przemilczeć swój sekret albo skłamać, żeby go ukryć. Nikt nie wymyśla faktów, których nie ma w jego aktach.",
    "Po kolei mówicie, gdzie byliście w pociągu. Potem odkrywacie dowody, sprawdzacie trasy na mapie i zadajecie sobie pytania.",
    "Na końcu każdy w tajemnicy wskazuje sprawcę, motyw, sposób zniknięcia i najważniejszy dowód.",
  ],
  win: "Grupa wygrywa, jeśli sprawcę wskaże więcej niż połowa pozostałych graczy. W innym razie wygrywa sprawca.",
};
