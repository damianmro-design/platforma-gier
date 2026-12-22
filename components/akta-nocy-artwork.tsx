"use client";

import { useState, type ReactNode } from "react";

export type AktaNocyEvidenceArtworkId =
  | "monitoring-gap"
  | "door-log"
  | "late-message"
  | "missing-drive"
  | "scheduled-message"
  | "mirror-photo"
  | "hallway-audio"
  | "medical-window"
  | "wicher-file";

export type AktaNocyStageArtworkKind =
  | "reconstruction"
  | "accusation"
  | "reveal"
  | "culprit"
  | "closed";

const PAPER = "#d9c6a4";
const PAPER_DARK = "#b59d79";
const INK = "#241a15";
const RED = "#8f251e";
const GOLD = "#b97838";
const NIGHT = "#090605";

function EvidenceFrame({
  children,
  label,
  number,
}: {
  children: ReactNode;
  label: string;
  number: string;
}) {
  return (
    <svg
      viewBox="0 0 900 1125"
      data-artwork="true"
      preserveAspectRatio="xMidYMid meet"
      className="block h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={`paper-${number}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ead9b8" />
          <stop offset=".55" stopColor={PAPER} />
          <stop offset="1" stopColor="#bda57f" />
        </linearGradient>
        <filter id={`shadow-${number}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="18" stdDeviation="20" floodColor="#000" floodOpacity=".55" />
        </filter>
        <pattern id={`grain-${number}`} width="48" height="48" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="11" r="1" fill="#23170f" opacity=".045" />
          <circle cx="34" cy="18" r=".8" fill="#23170f" opacity=".035" />
          <circle cx="20" cy="39" r=".7" fill="#23170f" opacity=".04" />
          <path d="M2 29h16M29 4h10" stroke="#6a4b36" strokeWidth=".7" opacity=".035" />
        </pattern>
        <radialGradient id={`vignette-${number}`} cx=".5" cy=".45" r=".75">
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </radialGradient>
      </defs>

      <rect width="900" height="1125" fill="#090605" />
      <g transform="translate(62 48) rotate(-1 388 505)" filter={`url(#shadow-${number})`}>
        <rect width="776" height="1018" rx="9" fill={`url(#paper-${number})`} />
        <rect width="776" height="1018" rx="9" fill={`url(#grain-${number})`} />
        <path d="M0 0h776v1018H0z" fill={`url(#vignette-${number})`} opacity=".22" />
        <path d="M24 19h728M24 994h728" stroke="#6e513c" strokeOpacity=".25" />
        <g transform="translate(46 42)">
          <text x="0" y="22" fill={INK} fontFamily="Georgia, serif" fontWeight="700" fontSize="20" letterSpacing="4">
            HOTEL NOCTIS · WARSZAWA
          </text>
          <text x="0" y="53" fill="#664c39" fontFamily="Arial, sans-serif" fontSize="11" letterSpacing="2">
            AKTA NOCY · SPRAWA 001 · APARTAMENT 214
          </text>
          <text x="640" y="20" textAnchor="end" fill={RED} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="15" letterSpacing="3">
            DOWÓD {number}
          </text>
          <line x1="0" y1="72" x2="684" y2="72" stroke="#6f513d" strokeOpacity=".5" strokeWidth="2" />
        </g>
        <g transform="translate(46 132)">{children}</g>
      </g>
    </svg>
  );
}

function Stamp({ x, y, text, rotate = -5 }: { x: number; y: number; text: string; rotate?: number }) {
  // Ramka rośnie razem z tekstem i trzyma się prawej krawędzi kartki.
  const width = Math.max(200, Math.round(text.length * 17.5 + 48));
  const left = Math.min(x, 684 - width);
  return (
    <g transform={`translate(${left} ${y}) rotate(${rotate})`}>
      <rect width={width} height="54" rx="5" fill="none" stroke={RED} strokeWidth="4" opacity=".8" />
      <text x={width / 2} y="35" textAnchor="middle" fill={RED} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="19" letterSpacing="3">
        {text}
      </text>
    </g>
  );
}

function Title({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <text x="0" y="34" fill={INK} fontFamily="Georgia, serif" fontWeight="700" fontSize="42">
        {title}
      </text>
      <text x="0" y="68" fill="#6d513c" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14" letterSpacing="2">
        {subtitle}
      </text>
      <line x1="0" y1="91" x2="684" y2="91" stroke="#6f513d" strokeOpacity=".5" />
    </>
  );
}

function SmallText({ x, y, children, bold = false }: { x: number; y: number; children: ReactNode; bold?: boolean }) {
  return (
    <text x={x} y={y} fill={INK} fontFamily="Arial, sans-serif" fontWeight={bold ? "800" : "500"} fontSize="20">
      {children}
    </text>
  );
}

function MonitoringArt() {
  return (
    <EvidenceFrame label="Raport monitoringu z luką w nagraniu" number="A-01">
      <Title title="RAPORT MONITORINGU" subtitle="KAMERA C-02 · KORYTARZ, PIĘTRO 2" />
      <g transform="translate(0 126)">
        <rect width="684" height="300" rx="8" fill="#18130f" stroke="#5e4b3c" strokeWidth="3" />
        <g opacity=".85">
          <rect x="28" y="36" width="220" height="210" fill="#0b0b0a" stroke="#7b684f" />
          <path d="M28 246 100 70h75l73 176" fill="#18120d" />
          <path d="M138 70v176" stroke="#7b4b26" strokeWidth="10" opacity=".5" />
          <text x="48" y="228" fill="#d4c3a8" fontFamily="monospace" fontSize="13">22:48:12</text>
          <rect x="436" y="36" width="220" height="210" fill="#0b0b0a" stroke="#7b684f" />
          <path d="M436 246 508 70h75l73 176" fill="#18120d" />
          <path d="M546 70v176" stroke="#7b4b26" strokeWidth="10" opacity=".5" />
          <text x="456" y="228" fill="#d4c3a8" fontFamily="monospace" fontSize="13">22:56:08</text>
        </g>
        <rect x="260" y="78" width="164" height="110" rx="8" fill="#070605" stroke={RED} strokeWidth="3" />
        <text x="342" y="122" textAnchor="middle" fill="#d8c6a8" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="15">BRAK</text>
        <text x="342" y="148" textAnchor="middle" fill="#d8c6a8" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="15">NAGRANIA</text>
        <text x="342" y="173" textAnchor="middle" fill="#a94a3d" fontFamily="monospace" fontSize="12">07:54 MIN</text>
      </g>
      <Stamp x={420} y={466} text="LUKA 22:48–22:56" rotate={-3} />
      <g transform="translate(0 560)">
        <SmallText x={0} y={0} bold>USTALENIA TECHNICZNE</SmallText>
        <SmallText x={0} y={42}>• brak dotyczy wyłącznie kamery C-02</SmallText>
        <SmallText x={0} y={76}>• system nie został uruchomiony ponownie</SmallText>
        <SmallText x={0} y={110}>• zapis wraca dokładnie o 22:56:08</SmallText>
        <SmallText x={0} y={144}>• możliwa ręczna ingerencja w zapis</SmallText>
        <line x1="0" y1="182" x2="684" y2="182" stroke="#876b52" opacity=".45" />
        <SmallText x={0} y={226} bold>PYTANIE ŚLEDCZE</SmallText>
        <text x="0" y="264" fill={RED} fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="24">
          Kto skorzystał z niemal ośmiu minut ciemności?
        </text>
      </g>
    </EvidenceFrame>
  );
}

function DoorLogArt() {
  const rows = [
    ["22:47:31", "KARTA 214", "DOSTĘP PRZYJĘTY"],
    ["22:47:36", "DRZWI", "OTWARCIE"],
    ["22:47:40", "DRZWI", "ZAMKNIĘCIE"],
    ["22:49:32", "OD WEWNĄTRZ", "OTWARCIE"],
    ["22:49:38", "DRZWI", "ZAMKNIĘCIE"],
    ["22:54:09", "OD WEWNĄTRZ", "OTWARCIE"],
    ["22:54:14", "DRZWI", "ZAMKNIĘCIE"],
    ["23:05:41", "MASTER", "DOSTĘP SERWISOWY"],
  ];
  return (
    <EvidenceFrame label="Rejestr wejść do apartamentu 214" number="A-02">
      <Title title="REJESTR ZAMKA" subtitle="APARTAMENT 214 · CZYTNIK HN-214" />
      <g transform="translate(0 132)">
        <rect width="684" height="420" rx="6" fill="#cbb893" stroke="#6e513c" strokeWidth="2" />
        <rect width="684" height="42" fill="#423126" />
        <text x="24" y="27" fill="#ead9b8" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13">CZAS</text>
        <text x="180" y="27" fill="#ead9b8" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13">ŹRÓDŁO</text>
        <text x="420" y="27" fill="#ead9b8" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13">ZDARZENIE</text>
        {rows.map((row, index) => (
          <g key={row[0]} transform={`translate(0 ${42 + index * 46})`}>
            <rect width="684" height="46" fill={index === 3 || index === 5 ? "#cda991" : index % 2 ? "#d7c5a4" : "#dfcfaf"} />
            <text x="24" y="30" fill={INK} fontFamily="monospace" fontWeight="700" fontSize="16">{row[0]}</text>
            <text x="180" y="30" fill={INK} fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14">{row[1]}</text>
            <text x="420" y="30" fill={index === 3 || index === 5 ? RED : INK} fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13">{row[2]}</text>
          </g>
        ))}
        <ellipse cx="475" cy="295" rx="185" ry="31" fill="none" stroke={RED} strokeWidth="5" transform="rotate(-2 475 295)" />
      </g>
      <Stamp x={420} y={580} text="WYJŚCIE 22:54" />
      <g transform="translate(0 675)">
        <SmallText x={0} y={0} bold>UWAGA</SmallText>
        <SmallText x={0} y={42}>O 22:49 i 22:54 drzwi otwarto od środka.</SmallText>
        <SmallText x={0} y={76}>W obu przypadkach nie zarejestrowano użycia karty.</SmallText>
        <line x1="0" y1="122" x2="684" y2="122" stroke="#876b52" opacity=".45" />
        <text x="0" y="180" fill={RED} fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="21">
          Kogo wpuszczono o 22:49 i kto wyszedł o 22:54?
        </text>
      </g>
    </EvidenceFrame>
  );
}

function LateMessageArt() {
  return (
    <EvidenceFrame label="Wiadomość wysłana o 23:02" number="A-03">
      <Title title="WIADOMOŚĆ 23:02" subtitle="KONTO MARKA RADECKIEGO → OSKAR DĘBSKI" />
      <g transform="translate(120 122)">
        <rect width="444" height="500" rx="52" fill="#171513" stroke="#45372d" strokeWidth="7" />
        <rect x="24" y="44" width="396" height="396" rx="22" fill="#0b0b0b" />
        <circle cx="222" cy="22" r="8" fill="#3b312a" />
        <text x="222" y="92" textAnchor="middle" fill="#d7c9b7" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="22">Marek Radecki</text>
        <rect x="52" y="146" width="330" height="168" rx="24" fill="#2d2b29" />
        <text x="78" y="188" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="21">Nie publikuj nic.</text>
        <text x="78" y="220" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="21">Muszę to sprawdzić</text>
        <text x="78" y="252" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="21">jeszcze raz.</text>
        <text x="78" y="284" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="21">Odezwę się rano.</text>
        <text x="376" y="346" textAnchor="end" fill="#a39a90" fontFamily="monospace" fontSize="17">23:02</text>
      </g>
      <Stamp x={430} y={655} text="WYSŁANO 23:02" rotate={-4} />
      <g transform="translate(0 770)">
        <SmallText x={0} y={0} bold>CO WIEMY</SmallText>
        <SmallText x={0} y={38}>• wiadomość dotarła do Oskara o 23:02</SmallText>
        <SmallText x={0} y={72}>• nie wiadomo jeszcze, z którego urządzenia ją wysłano</SmallText>
      </g>
    </EvidenceFrame>
  );
}

function ScheduledMessageArt() {
  return (
    <EvidenceFrame label="Metadane zaplanowanej wiadomości" number="B-01">
      <Title title="METADANE WIADOMOŚCI" subtitle="LAPTOP MARKA RADECKIEGO" />
      <g transform="translate(22 128)">
        <rect x="40" y="0" width="560" height="372" rx="18" fill="#171513" stroke="#45372d" strokeWidth="6" />
        <rect x="62" y="22" width="516" height="328" rx="6" fill="#0b0b0b" />
        <path d="M0 384h640l-26 34H26Z" fill="#2b2622" stroke="#45372d" strokeWidth="4" />
        <text x="92" y="66" fill="#d7c9b7" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="20">Do: Oskar Dębski</text>
        <line x1="92" y1="84" x2="548" y2="84" stroke="#3b312a" strokeWidth="2" />
        <text x="92" y="122" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="19">Nie publikuj nic. Muszę to sprawdzić</text>
        <text x="92" y="150" fill="#f1ece6" fontFamily="Arial, sans-serif" fontSize="19">jeszcze raz. Odezwę się rano.</text>
        <rect x="92" y="190" width="456" height="122" rx="12" fill="#17110e" stroke={RED} strokeWidth="3" />
        <text x="320" y="240" textAnchor="middle" fill="#cda98d" fontFamily="monospace" fontSize="21">UTWORZONO  22:53:41</text>
        <text x="320" y="282" textAnchor="middle" fill="#e97868" fontFamily="monospace" fontWeight="800" fontSize="21">WYŚLIJ O   23:02:00</text>
      </g>
      <Stamp x={400} y={585} text="ZAPLANOWANO 22:53" rotate={-4} />
      <g transform="translate(0 720)">
        <SmallText x={0} y={0} bold>CO MÓWIĄ DANE</SmallText>
        <SmallText x={0} y={42}>• wiadomość napisano na laptopie, nie na telefonie</SmallText>
        <SmallText x={0} y={78}>• konto było już zalogowane</SmallText>
        <SmallText x={0} y={114}>• ustawiono ją dziewięć minut przed wysłaniem</SmallText>
      </g>
    </EvidenceFrame>
  );
}

function DriveArt() {
  return (
    <EvidenceFrame label="Puste etui po pendrivie" number="A-04">
      <Title title="BRAKUJĄCY NOŚNIK" subtitle="BIURKO W APARTAMENCIE 214" />
      <g transform="translate(42 126)">
        <rect x="0" y="0" width="600" height="470" rx="14" fill="#6b4a31" stroke="#4d3321" strokeWidth="4" />
        <path d="M0 96h600M0 212h600M0 338h600" stroke="#5a3c27" strokeWidth="3" opacity=".6" />
        <g transform="translate(96 96) rotate(-5 200 140)">
          <path d="M0 0h408v-26q0-22-22-22H22Q0-48 0-26Z" fill="#0f0d0c" stroke="#33291f" strokeWidth="4" />
          <rect x="0" y="0" width="408" height="262" rx="16" fill="#151210" stroke="#33291f" strokeWidth="4" />
          <rect x="24" y="24" width="360" height="214" rx="10" fill="#262019" />
          <rect x="94" y="92" width="220" height="78" rx="10" fill="#0b0908" stroke="#c98b4f" strokeWidth="4" strokeDasharray="12 10" />
          <text x="204" y="139" textAnchor="middle" fill="#c98b4f" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="22" letterSpacing="4">PUSTE</text>
        </g>
        <g transform="translate(392 372) rotate(4)">
          <rect width="180" height="66" rx="5" fill={PAPER} stroke="#75614d" strokeWidth="2" />
          <text x="90" y="42" textAnchor="middle" fill={INK} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="23">ŚLAD NR 4</text>
        </g>
      </g>
      <Stamp x={390} y={622} text="NOŚNIKA NIE MA" rotate={3} />
      <g transform="translate(0 742)">
        <SmallText x={0} y={0} bold>USTALENIA</SmallText>
        <SmallText x={0} y={38}>• na biurku leżało otwarte, puste etui na pendrive</SmallText>
        <SmallText x={0} y={72}>• Marek trzymał w nim najważniejsze materiały</SmallText>
        <SmallText x={0} y={106}>• laptop i telefon zostały na miejscu</SmallText>
      </g>
    </EvidenceFrame>
  );
}

function MirrorArt() {
  return (
    <EvidenceFrame label="Zdjęcie z odbiciem osoby z identyfikatorem prasowym" number="B-02">
      <Title title="FOTOGRAFIA Z KORYTARZA" subtitle="PLIK IMG_8241 · 22:49:27" />
      <g transform="translate(55 128) rotate(2 285 300)">
        <rect width="574" height="620" fill="#e2d6c1" stroke="#7b6550" strokeWidth="3" />
        <rect x="28" y="28" width="518" height="475" fill="#15100d" />
        <path d="M28 503 168 116h250l128 387" fill="#0b0908" />
        <path d="M267 112v391" stroke="#6d3e25" strokeWidth="18" opacity=".55" />
        <rect x="366" y="115" width="114" height="245" rx="4" fill="#251713" stroke="#a46d43" strokeWidth="4" />
        <g transform="translate(390 170)" opacity=".92">
          <ellipse cx="44" cy="48" rx="28" ry="38" fill="#080707" />
          <path d="M10 90q34-28 68 0l28 120H-15Z" fill="#090808" />
          <rect x="50" y="112" width="64" height="36" rx="4" fill="#d1c0a3" transform="rotate(6 82 130)" />
          <text x="82" y="136" textAnchor="middle" fill={RED} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" transform="rotate(6 82 136)">PRESS</text>
        </g>
        <text x="38" y="555" fill="#4a3529" fontFamily="Georgia, serif" fontStyle="italic" fontSize="23">„odbicie, nie twarz”</text>
        <text x="520" y="585" textAnchor="end" fill="#6d5543" fontFamily="monospace" fontSize="14">22:49:27</text>
      </g>
      <Stamp x={412} y={790} text="IDENTYFIKATOR PRASOWY" rotate={-4} />
    </EvidenceFrame>
  );
}

function AudioArt() {
  return (
    <EvidenceFrame label="Nagranie audio z korytarza" number="B-03">
      <Title title="NAGRANIE AUDIO" subtitle="PLIK VID_2251 · DŹWIĘK W TLE FILMU" />
      <g transform="translate(0 140)">
        <rect width="684" height="330" rx="18" fill="#15110f" stroke="#66503c" strokeWidth="3" />
        <text x="38" y="54" fill="#cbb89b" fontFamily="monospace" fontSize="14">00:00:11.42 / 00:00:17.09</text>
        <g transform="translate(35 112)">
          {Array.from({ length: 48 }).map((_, i) => {
            const h = 18 + ((i * 37) % 92);
            return <rect key={i} x={i * 12.7} y={(120 - h) / 2} width="5" height={h} rx="2" fill={i > 15 && i < 37 ? "#c95b4c" : "#80654c"} />;
          })}
        </g>
        <line x1="342" y1="96" x2="342" y2="252" stroke="#e0c9a4" strokeWidth="3" />
        <text x="342" y="290" textAnchor="middle" fill="#e0c9a4" fontFamily="monospace" fontWeight="800" fontSize="19">GODZ. 22:51:08</text>
      </g>
      <g transform="translate(32 520)">
        <rect width="620" height="162" rx="8" fill="#c7b38f" fillOpacity=".75" stroke="#84694f" strokeWidth="2" />
        <text x="30" y="42" fill="#5a4030" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13" letterSpacing="2">TRANSKRYPCJA · FRAGMENT ROZMOWY</text>
        <text x="310" y="104" textAnchor="middle" fill={RED} fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="31">„Nie zniszczysz mi kariery.”</text>
      </g>
      <Stamp x={402} y={704} text="GŁOS MĘSKI" />
      <g transform="translate(0 782)">
        <SmallText x={0} y={0} bold>ANALIZA</SmallText>
        <SmallText x={0} y={36}>Nie da się rozpoznać, kto mówi.</SmallText>
        <SmallText x={0} y={68}>Chwilę później słychać trzask i rozmowa się urywa.</SmallText>
      </g>
    </EvidenceFrame>
  );
}

function MedicalArt() {
  return (
    <EvidenceFrame label="Wstępna karta medyczna Marka Radeckiego" number="B-04">
      <Title title="WSTĘPNA KARTA MEDYCZNA" subtitle="BADANIE NA MIEJSCU · APARTAMENT 214" />
      <g transform="translate(0 132)">
        <rect width="684" height="470" rx="6" fill="#d7c7aa" stroke="#6e513c" strokeWidth="2" />
        <text x="30" y="52" fill={INK} fontFamily="Arial, sans-serif" fontWeight="800" fontSize="14">PACJENT</text>
        <text x="205" y="52" fill={INK} fontFamily="Georgia, serif" fontWeight="700" fontSize="23">Marek Radecki</text>
        <text x="30" y="98" fill={INK} fontFamily="Arial, sans-serif" fontWeight="800" fontSize="14">MIEJSCE</text>
        <text x="205" y="98" fill={INK} fontFamily="Arial, sans-serif" fontSize="18">Hotel Noctis · apartament 214</text>
        <line x1="28" y1="124" x2="656" y2="124" stroke="#80664e" opacity=".5" />
        <text x="30" y="174" fill={INK} fontFamily="Arial, sans-serif" fontWeight="800" fontSize="14">WSTĘPNY PRZEDZIAŁ CZASU ŚMIERCI</text>
        <rect x="28" y="199" width="628" height="115" rx="8" fill="#c6ad89" stroke={RED} strokeWidth="3" />
        <text x="342" y="270" textAnchor="middle" fill={RED} fontFamily="Georgia, serif" fontWeight="700" fontSize="50">22:50–22:55</text>
        <text x="30" y="362" fill={INK} fontFamily="Arial, sans-serif" fontSize="18">Przyczyna: uraz głowy po upadku na krawędź biurka.</text>
        <text x="30" y="402" fill={INK} fontFamily="Arial, sans-serif" fontSize="18">Przesunięte krzesło. Możliwa szarpanina.</text>
      </g>
      <Stamp x={402} y={655} text="PRZED 23:02" rotate={-5} />
      <g transform="translate(0 780)">
        <SmallText x={0} y={0} bold>ZNACZENIE DLA ŚLEDZTWA</SmallText>
        <SmallText x={0} y={42}>Gdy wysłano wiadomość z 23:02, Marek już nie żył.</SmallText>
      </g>
    </EvidenceFrame>
  );
}

function LastFileArt() {
  return (
    <EvidenceFrame label="Ostatni plik roboczy Marka Radeckiego" number="B-05">
      <Title title="OSTATNI PLIK" subtitle="LAPTOP MARKA · OSTATNIO OTWIERANE" />
      <g transform="translate(0 126)">
        <rect width="684" height="250" rx="10" fill="#17120f" stroke="#5b4535" strokeWidth="3" />
        <rect x="26" y="28" width="632" height="62" rx="6" fill="#4a1d17" />
        <text x="48" y="67" fill="#f0dcb9" fontFamily="monospace" fontWeight="700" fontSize="21">PODOPIECZNY_notatki_redakcyjne.docx</text>
        <rect x="26" y="102" width="632" height="54" rx="6" fill="#211a16" />
        <text x="48" y="136" fill="#a8957a" fontFamily="monospace" fontSize="19">SERAFIN_finanse_2026.xlsx</text>
        <rect x="26" y="168" width="632" height="54" rx="6" fill="#211a16" />
        <text x="48" y="202" fill="#a8957a" fontFamily="monospace" fontSize="19">pendrive_czarny / kopia</text>
      </g>
      <g transform="translate(50 414) rotate(-1.5 290 150)">
        <rect width="584" height="300" rx="4" fill="#efe3ca" stroke="#a58b68" strokeWidth="2" />
        <path d="M36 88h512M36 136h512M36 184h512M36 232h512" stroke="#b9a37f" strokeWidth="1.5" />
        <text x="40" y="78" fill="#2f2620" fontFamily="Georgia, serif" fontStyle="italic" fontSize="26">„Porozmawiam z nim jeszcze dziś.</text>
        <text x="40" y="126" fill="#2f2620" fontFamily="Georgia, serif" fontStyle="italic" fontSize="26">Jeśli redakcja to zobaczy,</text>
        <text x="40" y="174" fill={RED} fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="26">jego kariera może się skończyć.”</text>
        <text x="544" y="268" textAnchor="end" fill="#6d5543" fontFamily="Georgia, serif" fontStyle="italic" fontSize="22">M.R., godz. 21:58</text>
      </g>
      <Stamp x={360} y={744} text="BRAK NAZWISKA" />
      <g transform="translate(0 836)">
        <text x="0" y="24" fill={RED} fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="26">
          Kogo Marek nazywał swoim podopiecznym?
        </text>
      </g>
    </EvidenceFrame>
  );
}

export function AktaNocyEvidenceArtwork({
  id,
  className = "",
}: {
  id: AktaNocyEvidenceArtworkId | string;
  className?: string;
}) {
  return (
    <div className={`aspect-[4/5] overflow-hidden bg-[#090605] ${className}`}>
      {id === "monitoring-gap" && <MonitoringArt />}
      {id === "door-log" && <DoorLogArt />}
      {id === "late-message" && <LateMessageArt />}
      {id === "missing-drive" && <DriveArt />}
      {id === "scheduled-message" && <ScheduledMessageArt />}
      {id === "mirror-photo" && <MirrorArt />}
      {id === "hallway-audio" && <AudioArt />}
      {id === "medical-window" && <MedicalArt />}
      {id === "wicher-file" && <LastFileArt />}
      {![
        "monitoring-gap",
        "door-log",
        "late-message",
        "missing-drive",
        "scheduled-message",
        "mirror-photo",
        "hallway-audio",
        "medical-window",
        "wicher-file",
      ].includes(id) && (
        <div className="grid aspect-[4/5] place-items-center bg-[#120907] p-8 text-center text-sm text-orange-50/50">
          Materiał dowodowy
        </div>
      )}
    </div>
  );
}

function StageCanvas({
  kind,
}: {
  kind: AktaNocyStageArtworkKind;
}) {
  const isReconstruction = kind === "reconstruction";
  const isAccusation = kind === "accusation";
  const isReveal = kind === "reveal";
  const isCulprit = kind === "culprit";
  const isClosed = kind === "closed";

  return (
    <svg
      viewBox="0 0 1500 850"
      data-artwork="true"
      preserveAspectRatio="xMidYMid meet"
      className="block h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={
        isReconstruction
          ? "Materiały do rekonstrukcji nocy"
          : isAccusation
            ? "Akt oskarżenia"
            : isCulprit
              ? "Ujawnienie sprawcy"
              : isClosed
                ? "Sprawa zamknięta"
                : "Materiały ujawnienia"
      }
    >
      <defs>
        <linearGradient id={`stage-bg-${kind}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#080504" />
          <stop offset=".48" stopColor="#1f0e0b" />
          <stop offset="1" stopColor="#090504" />
        </linearGradient>
        <radialGradient id={`stage-glow-${kind}`} cx=".65" cy=".3" r=".7">
          <stop offset="0" stopColor={isCulprit ? "#991b1b" : "#c26122"} stopOpacity=".35" />
          <stop offset=".55" stopColor="#7f1d1d" stopOpacity=".08" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`stage-shadow-${kind}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="20" stdDeviation="20" floodColor="#000" floodOpacity=".6" />
        </filter>
      </defs>
      <rect width="1500" height="850" fill={`url(#stage-bg-${kind})`} />
      <rect width="1500" height="850" fill={`url(#stage-glow-${kind})`} />

      {isReconstruction && (
        <>
          <text x="750" y="120" textAnchor="middle" fill="#c98b4f" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" letterSpacing="7">REKONSTRUKCJA NOCY</text>
          <text x="750" y="215" textAnchor="middle" fill="#f1e3cf" fontFamily="Georgia, serif" fontWeight="700" fontSize="66">Co wydarzyło się naprawdę?</text>
          <path d="M150 560C360 470 560 640 760 540S1160 470 1350 560" fill="none" stroke="#9a3328" strokeWidth="6" strokeDasharray="14 12" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i} transform={`translate(${96 + i * 188} ${i % 2 ? 420 : 360}) rotate(${[-4, 3, -2, 4, -3, 2, -4][i]} 85 110)`} filter={`url(#stage-shadow-${kind})`}>
              <rect width="170" height="220" rx="4" fill="#d3c0a1" />
              <circle cx="85" cy="14" r="9" fill="#a3322a" />
              <text x="85" y="150" textAnchor="middle" fill={RED} fontFamily="Georgia, serif" fontWeight="700" fontSize="96">?</text>
            </g>
          ))}
        </>
      )}

      {isAccusation && (
        <>
          <g transform="translate(180 85) rotate(-2 555 330)" filter={`url(#stage-shadow-${kind})`}>
            <rect width="1110" height="650" rx="10" fill={PAPER} />
            <text x="72" y="82" fill={INK} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" letterSpacing="5">HOTEL NOCTIS · AKTA NOCY</text>
            <text x="72" y="170" fill={INK} fontFamily="Georgia, serif" fontWeight="700" fontSize="70">AKT OSKARŻENIA</text>
            <line x1="72" y1="205" x2="1035" y2="205" stroke="#765b46" strokeWidth="3" />
            <text x="72" y="270" fill="#66503d" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18">OSKARŻAM:</text>
            <line x1="250" y1="278" x2="985" y2="278" stroke="#6d5542" strokeWidth="2" />
            <text x="72" y="350" fill="#66503d" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18">MOTYW:</text>
            <line x1="250" y1="358" x2="985" y2="358" stroke="#6d5542" strokeWidth="2" />
            <text x="72" y="430" fill="#66503d" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18">KLUCZOWY DOWÓD:</text>
            <line x1="310" y1="438" x2="985" y2="438" stroke="#6d5542" strokeWidth="2" />
            <g transform="translate(760 490) rotate(-6 130 35)">
              <rect x="-15" width="290" height="70" rx="5" fill="none" stroke={RED} strokeWidth="5" />
              <text x="130" y="44" textAnchor="middle" fill={RED} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" letterSpacing="4">OSTATECZNE</text>
            </g>
            <text x="72" y="585" fill="#80654e" fontFamily="Georgia, serif" fontStyle="italic" fontSize="24">Po podpisaniu decyzji nie można zmienić.</text>
          </g>
        </>
      )}

      {isReveal && (
        <>
          <text x="750" y="105" textAnchor="middle" fill="#c98b4f" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" letterSpacing="7">UJAWNIENIE</text>
          <text x="750" y="180" textAnchor="middle" fill="#f1e3cf" fontFamily="Georgia, serif" fontWeight="700" fontSize="62">Fakty zaczynają się łączyć.</text>
          <g transform="translate(150 255)">
            {[0,1,2,3].map((i) => (
              <g key={i} transform={`translate(${i*300} ${i%2?28:0}) rotate(${i%2?3:-3} 125 150)`}>
                <rect width="250" height="310" fill="#d4c3a6" filter={`url(#stage-shadow-${kind})`} />
                <rect x="24" y="26" width="202" height="158" fill="#17110e" />
                <g fill="none" stroke="#d9a566" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
                  {i === 0 && <><rect x="66" y="78" width="88" height="56" rx="8" /><path d="M154 96l32-17v54l-32-17" /></>}
                  {i === 1 && <><rect x="86" y="50" width="78" height="112" rx="3" /><circle cx="148" cy="108" r="4" fill="#d9a566" /><path d="M70 162h110" /></>}
                  {i === 2 && <><path d="M62 72h126v68H112l-26 24v-24H62Z" /><path d="M86 96h78M86 116h50" /></>}
                  {i === 3 && <><rect x="70" y="84" width="84" height="44" rx="6" /><path d="M154 94h28v24h-28" /></>}
                </g>
                <line x1="28" y1="220" x2="218" y2="220" stroke="#745947" strokeWidth="3" />
                <line x1="28" y1="244" x2="195" y2="244" stroke="#745947" strokeWidth="3" />
                <line x1="28" y1="268" x2="210" y2="268" stroke="#745947" strokeWidth="3" />
              </g>
            ))}
          </g>
          <path d="M280 640C520 490 725 720 960 535S1260 530 1330 420" fill="none" stroke="#9a3328" strokeWidth="6" strokeDasharray="12 12" />
        </>
      )}

      {isCulprit && (
        <>
          <text x="750" y="105" textAnchor="middle" fill="#d16050" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" letterSpacing="7">UJAWNIENIE SPRAWCY</text>
          <text x="750" y="205" textAnchor="middle" fill="#fff0dd" fontFamily="Georgia, serif" fontWeight="700" fontSize="86">MAKS WICHER</text>
          <text x="750" y="255" textAnchor="middle" fill="#c9a37a" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="22" letterSpacing="6">REPORTER · IDENTYFIKATOR PRESS</text>
          <g transform="translate(455 330)" filter={`url(#stage-shadow-${kind})`}>
            <rect width="590" height="320" rx="16" fill="#541a15" stroke="#a24938" strokeWidth="4" />
            <circle cx="295" cy="95" r="54" fill="#1d0b09" stroke="#bd8243" strokeWidth="8" />
            <rect x="118" y="188" width="354" height="72" rx="10" fill="#d6c4a4" />
            <text x="295" y="233" textAnchor="middle" fill={RED} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="30" letterSpacing="8">PRESS</text>
          </g>
          <g transform="translate(1050 620) rotate(-7 120 32)">
            <rect width="240" height="64" rx="4" fill="none" stroke="#d04a3c" strokeWidth="5" />
            <text x="120" y="42" textAnchor="middle" fill="#e36254" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="20" letterSpacing="4">SPRAWCA</text>
          </g>
        </>
      )}

      {isClosed && (
        <>
          <g transform="translate(230 105) rotate(-2 520 290)" filter={`url(#stage-shadow-${kind})`}>
            <path d="M0 82h315l72-64h654v580H0Z" fill="#4d1813" stroke="#8f3d2f" strokeWidth="4" />
            <text x="80" y="215" fill="#f2dfc1" fontFamily="Georgia, serif" fontWeight="700" fontSize="72">AKTA NOCY</text>
            <text x="82" y="270" fill="#c68e57" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18" letterSpacing="6">SPRAWA 001 · APARTAMENT 214</text>
            <g transform="translate(330 350) rotate(-8 330 55)">
              <rect width="660" height="110" rx="7" fill="none" stroke="#d74f40" strokeWidth="8" />
              <text x="330" y="72" textAnchor="middle" fill="#e35e4e" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="42" letterSpacing="7">SPRAWA ZAMKNIĘTA</text>
            </g>
          </g>
          <text x="750" y="775" textAnchor="middle" fill="#a88663" fontFamily="Georgia, serif" fontStyle="italic" fontSize="26">Prawda była w aktach od początku.</text>
        </>
      )}
    </svg>
  );
}

export function AktaNocyStageArtwork({
  kind,
  className = "",
}: {
  kind: AktaNocyStageArtworkKind;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const labels: Record<AktaNocyStageArtworkKind, string> = {
    reconstruction: "Materiały do rekonstrukcji nocy",
    accusation: "Akt oskarżenia",
    reveal: "Materiały ujawnienia",
    culprit: "Ujawnienie sprawcy",
    closed: "Sprawa zamknięta",
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`akta-stage-art group relative mt-6 block aspect-[30/17] w-full overflow-hidden rounded-2xl border border-orange-100/10 bg-black/35 text-left shadow-[0_18px_60px_rgba(0,0,0,.35)] ${className}`}
      >
        <StageCanvas kind={kind} />
        <span className="absolute bottom-3 right-3 rounded-full border border-orange-100/15 bg-black/75 px-3 py-1.5 text-[11px] font-black uppercase tracking-[.15em] text-orange-50/80 backdrop-blur">
          powiększ
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels[kind]}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/92 p-3 backdrop-blur-md sm:p-8"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 z-10 rounded-full border border-white/15 bg-black/75 px-4 py-2 text-xs font-black text-white"
          >
            ZAMKNIJ ×
          </button>
          <div
            className="w-full max-w-6xl overflow-hidden rounded-xl shadow-[0_35px_120px_rgba(0,0,0,.82)]"
            onClick={(event) => event.stopPropagation()}
          >
            <StageCanvas kind={kind} />
          </div>
        </div>
      )}
    </>
  );
}
