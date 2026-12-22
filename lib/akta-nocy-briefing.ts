// Wprowadzenie do sprawy. Widzą je wszyscy na pierwszym ekranie.
// To jawne fakty: nie wpisuj tu niczego, co zdradza sekret którejś postaci.
export type AktaNocyBriefing = {
  number: string;
  title: string;
  place: string;
  victim: string;
  lines: string[];
  task: string;
};

export const APARTAMENT_214_BRIEFING: AktaNocyBriefing = {
  number: "001",
  title: "Apartament 214",
  place: "Hotel Noctis, Warszawa. Noc po zamkniętej gali.",
  victim: "Marek Radecki, dziennikarz śledczy",
  lines: [
    "O 23:05 obsługa otwiera apartament 214 i znajduje Marka. Nie żyje.",
    "Dwadzieścia minut wcześniej widziano go całego i zdrowego na 2 piętrze.",
    "Nikt nie opuścił hotelu. Wszyscy, którzy mieli z nim kontakt, siedzą teraz przy tym stole.",
  ],
  task: "Każdy coś ukrywa. Jedna osoba odpowiada za śmierć Marka. Znajdźcie ją.",
};

export const OSTATNI_KURS_BRIEFING: AktaNocyBriefing = {
  number: "002",
  title: "Ostatni Kurs",
  place: "Nocny ekspres N417 „Orion”. Sześć wagonów, środek nocy.",
  victim: "Adrian Socha, analityk finansowy",
  lines: [
    "Około 00:39 Adrian wraca do swojego przedziału w wagonie W5. O 01:04 już go nie ma.",
    "Telefon i bagaż zostały na miejscu. Nikt nie widział, żeby wysiadał.",
    "Po drodze pociąg zatrzymał się tylko raz: na dwie minuty, w Brzezinach Północnych.",
  ],
  task: "Każdy coś ukrywa. Jedna osoba odpowiada za zniknięcie Adriana. Znajdźcie ją.",
};
