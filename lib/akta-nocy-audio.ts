// Nagrania do Akt Nocy. Wystarczy wgrać plik o podanej nazwie do folderu
// public/akta-nocy/audio. Dopóki pliku nie ma, gra po prostu nie pokazuje
// odtwarzacza i działa jak dotąd.
const BASE = "/akta-nocy/audio";

export const AKTA_NOCY_AUDIO = {
  "apartament-214": {
    intro: `${BASE}/001-wstep.mp3`,
    ambience: `${BASE}/001-tlo.mp3`,
    reveal: `${BASE}/001-ujawnienie.mp3`,
  },
  "ostatni-kurs": {
    intro: `${BASE}/002-wstep.mp3`,
    ambience: `${BASE}/002-tlo.mp3`,
    reveal: `${BASE}/002-ujawnienie.mp3`,
  },
} as const;

export const AKTA_NOCY_STAMP_SOUND = `${BASE}/pieczatka.mp3`;

export const AKTA_NOCY_EVIDENCE_AUDIO: Record<string, string> = {
  "hallway-audio": `${BASE}/001-nagranie-korytarz.mp3`,
  "corridor-audio": `${BASE}/002-nagranie-w5.mp3`,
};
