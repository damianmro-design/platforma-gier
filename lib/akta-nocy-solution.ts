import "server-only";

export const AKTA_NOCY_SOLUTION = {
  culpritRoleKey: "reporter",
  culpritName: "Maks Wicher",
  motiveKey: "career",
  motiveLabel: "Kariera i reputacja zawodowa",
  // Ta sama lista jest w funkcji zapisującej wyniki do profilu (Supabase).
  // Zmieniaj obie naraz.
  decisiveEvidenceIds: [
    "scheduled-message",
    "mirror-photo",
    "hallway-audio",
    "medical-window",
    "wicher-file",
  ],
  reveal: {
    step1: {
      eyebrow: "UJAWNIENIE · CZĘŚĆ 1",
      title: "Najbardziej podejrzane ślady nie były planem sprawcy.",
      body:
        "Luka monitoringu naprawdę była celowa, ale nie stworzył jej zabójca. Paweł Lis skasował fragment zapisu, bo kamera nagrała, jak wynosi z magazynku hotelowy projektor. Usterka zamka również była prawdziwa, lecz nie była potrzebna do wejścia ani wyjścia sprawcy. Te dwa fakty przypadkiem zasłoniły prawdę.",
      bullets: [
        "Paweł odpowiadał za brak nagrania, ale nie za śmierć Marka.",
        "Igor miał mocny motyw finansowy, ale w kluczowych minutach kamera pokazuje go w lobby.",
        "Lena szukała pendrive'a, ale w kluczowych minutach siedziała przy barze w lobby.",
      ],
    },
    step2: {
      eyebrow: "UJAWNIENIE · CZĘŚĆ 2",
      title: "Prawdziwy przebieg najważniejszych minut.",
      body:
        "Wszystkie najważniejsze dowody zbiegają się między 22:47 a 22:55. Zdjęcie, nagranie, dane wiadomości, czas śmierci i ostatni plik Marka układają się w jedną historię.",
      timeline: [
        { time: "22:47", text: "Marek wraca do apartamentu 214." },
        { time: "22:49", text: "W odbiciu lustra pojawia się osoba z identyfikatorem prasowym, a chwilę później Marek otwiera drzwi od środka i wpuszcza ją do 214." },
        { time: "22:51", text: "Nagranie Miry rejestruje słowa: „Nie zniszczysz mi kariery”." },
        { time: "22:52", text: "Konfrontacja w pokoju kończy się śmiertelnym upadkiem Marka." },
        { time: "22:53", text: "Na laptopie Marka zostaje ustawiona wiadomość do wysłania o 23:02." },
        { time: "22:54", text: "Z pokoju znika pendrive, drzwi otwierają się od środka." },
        { time: "22:55", text: "Ktoś szybkim krokiem opuszcza korytarz 2 piętra." },
        { time: "23:02", text: "Zaplanowana wiadomość wysyła się automatycznie." },
      ],
    },
    step3: {
      eyebrow: "UJAWNIENIE · SPRAWCA",
      title: "Maks Wicher",
      subtitle: "Młody reporter",
      body:
        "Marek odkrył, że Maks wcześniej poważnie naruszył zasady pracy dziennikarskiej i zamierzał przekazać sprawę redakcji. Maks przyszedł do 214, żeby go powstrzymać, a Marek sam wpuścił go do środka. W trakcie gwałtownej konfrontacji Marek upadł i zmarł. Maks spanikował, zabrał pendrive z materiałami na swój temat i wykorzystał odblokowany laptop, żeby ustawić wiadomość na 23:02. O luce w monitoringu nawet nie wiedział.",
      whyItFits: [
        "Motyw dotyczył bezpośrednio kariery, dokładnie tak jak na nagraniu z 22:51.",
        "Na zdjęciu z 22:49 widać osobę z identyfikatorem prasowym, a Maks jest reporterem.",
        "Maks nie miał wiarygodnego alibi na 22:50–22:55.",
        "Plik „PODOPIECZNY” dotyczył Maksa. Sam nazywał Marka swoim mentorem.",
        "Zaplanowana wiadomość tłumaczy próbę przesunięcia czasu śmierci.",
      ],
    },
    step4: {
      eyebrow: "UJAWNIENIE · PEŁNE AKTA",
      title: "Każdy kłamał. Tylko jedna osoba kłamała o zbrodni.",
      body:
        "Sekrety pozostałych postaci były prawdziwe i miały tworzyć wiarygodne alternatywne tropy. To dlatego pojedynczy dowód nie wystarczał. Rozwiązanie powstawało dopiero po połączeniu czasu, możliwości wejścia, nagrania, metadanych i motywu.",
      redHerrings: [
        { name: "Nora Kwiecień", truth: "Ukrywała usterkę zamka, żeby chronić hotel." },
        { name: "Paweł Lis", truth: "Skasował nagranie, bo było na nim widać, jak wynosi hotelowy projektor." },
        { name: "Lena Brzoza", truth: "Chciała zdobyć pendrive i zatajała prawdziwy powód kłótni." },
        { name: "Igor Serafin", truth: "Miał finansowy motyw, ale kluczowe minuty spędził w lobby." },
        { name: "Sara Milewska", truth: "Bała się przyznać, że widziała kogoś uciekającego z korytarza." },
        { name: "Hubert Cichy", truth: "Na kilka minut zszedł z posterunku i nie wpisał tego do raportu." },
        { name: "Adriana Falk", truth: "Próbowała zatrzymać publikację o Igorze, proponując Markowi ugodę." },
        { name: "Tomasz Rey", truth: "Robił zdjęcia tam, gdzie nie było mu wolno." },
        { name: "Julia Narew", truth: "Od początku podejrzewała, że Marek nie żył już o 23:02." },
        { name: "Oskar Dębski", truth: "Bez zgody Marka skopiował część jego plików." },
        { name: "Mira Solska", truth: "Nagrywała w miejscu, w którym organizator tego zabronił." },
      ],
    },
  },
} as const;
