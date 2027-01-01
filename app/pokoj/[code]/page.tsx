import { cleanRoomCode } from "@/lib/room-code.mjs";
import GameLobbyPreparation from "@/components/game-lobby-preparation";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAktaNocyRoomConfig, lookupPlatformRoom } from "@/lib/platform-db";
import AktaFinishedRecovery from "./akta-finished-recovery";
import LobbyClient from "./lobby-client";

const GAME_LABELS: Record<string, string> = {
  "co-ludzie-powiedza": "Co Wy na to?",
  "zakrecone-haslo": "ZAKRĘCONE HASŁO",
  "pod-przykrywka": "POD PRZYKRYWKĄ",
  "akta-nocy": "AKTA NOCY",
  "tylko-my": "Tylko My",
  "va-banque": "Licytacja",
  "szyfr": "Szyfr",
};

const GAME_LOBBY: Record<string, { theme: string; title: string; copy: string }> = {
  "co-ludzie-powiedza": {
    theme: "room-theme-survey",
    title: "Zbierz ekipę i zaczynamy.",
    copy: "Gdy wszyscy będą gotowi, dzielicie się na drużyny i rusza teleturniej.",
  },
  "zakrecone-haslo": {
    theme: "room-theme-wheel",
    title: "Koło czeka na graczy.",
    copy: "Dołączcie tym samym kodem. Gdy wszyscy będą gotowi, gra ruszy automatycznie.",
  },
  "pod-przykrywka": {
    theme: "room-theme-undercover",
    title: "Zbierzcie ekipę. Nie ufajcie nikomu.",
    copy: "Po starcie każdy dostanie prywatne informacje. Nie pokazujcie swoich ekranów innym.",
  },
  "akta-nocy": {
    theme: "room-theme-akta",
    title: "Zbierz świadków. Otwieramy akta.",
    copy: "Po starcie każdy otrzyma tajną postać i własne informacje. Prowadzący rozpocznie sprawę, gdy wszyscy będą gotowi.",
  },
  "tylko-my": {
    theme: "room-theme-duo",
    title: "Tylko Wy. I żadnego podglądania.",
    copy: "Każde z Was gra na swoim telefonie. Nie potrzebujecie telewizora ani wspólnego ekranu. Odpowiedzi są prywatne do momentu, aż oboje je zatwierdzicie.",
  },
  "va-banque": {
    theme: "room-theme-va-banque",
    title: "Stół gotowy. Zbieramy graczy.",
    copy: "Każdy gra na swoim telefonie. Stawki pozostają prywatne aż do końca licytacji, a osoba, która utworzyła pokój, uruchamia grę, gdy wszyscy są gotowi.",
  },
  "szyfr": {
    theme: "room-theme-szyfr",
    title: "Zespół operacyjny prawie gotowy.",
    copy: "Każdy potrzebuje własnego telefonu. Nie pokazujcie sobie ekranów. Możecie mówić o wszystkim, co widzicie.",
  },
};

type RoomPageProps = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  let label = "";
  if (code) {
    try {
      const room = await lookupPlatformRoom(code);
      label = room ? GAME_LABELS[room.game_slug] ?? "" : "";
    } catch {
      label = "";
    }
  }
  const gameName = label ? label.charAt(0) + label.slice(1).toLowerCase() : "";
  const title = code
    ? `Pokój ${code}${gameName ? ` – ${gameName}` : ""} | zaGRAj`
    : "Pokój gry | zaGRAj";
  const description = gameName
    ? `Dołącz do gry ${gameName} w zaGRAj. Kod pokoju: ${code}. Wystarczy telefon, bez instalowania aplikacji.`
    : "Dołącz do pokoju w zaGRAj. Wystarczy telefon, bez instalowania aplikacji.";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", locale: "pl_PL", siteName: "zaGRAj" },
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();

  let room;

  try {
    room = await lookupPlatformRoom(code);
  } catch {
    return (
      <main className="room-shell">
        <section className="room-card">
          <span className="room-kicker">POKÓJ NIEDOSTĘPNY</span>
          <h1>Nie udało się połączyć z pokojem.</h1>
          <p className="room-copy">Spróbuj ponownie albo wróć na stronę główną.</p>
          <Link href="/">Wróć do platformy</Link>
        </section>
      </main>
    );
  }

  if (!room) {
    notFound();
  }

  const aktaConfig =
    room.game_slug === "akta-nocy" ? await getAktaNocyRoomConfig(code) : null;
  const isFinishedAkta = room.game_slug === "akta-nocy" && room.status === "finished";

  const lobby = isFinishedAkta
    ? {
        theme:
          aktaConfig?.case_key === "ostatni-kurs"
            ? "room-theme-akta room-theme-ostatni-kurs"
            : "room-theme-akta",
        title: "Akta są już zamknięte.",
        copy: "Jeśli brałeś udział w tej sprawie, możesz wrócić do finalnego ekranu. Ta sama sesja otworzy go automatycznie, a po utracie sesji użyj imienia i 6-znakowego kodu powrotu.",
      }
    : room.game_slug === "akta-nocy" && aktaConfig?.case_key === "ostatni-kurs"
      ? {
          theme: "room-theme-akta room-theme-ostatni-kurs",
          title:
            aktaConfig.play_mode === "auto"
              ? "Wszyscy na pokład. Śledztwo poprowadzi system."
              : "Wszyscy na pokład. Za chwilę rusza Ostatni Kurs.",
          copy:
            aktaConfig.play_mode === "auto"
              ? "Każdy dołącza jako gracz na własnym telefonie. Gdy wszyscy będą gotowi, system sam poprowadzi kolejne etapy sprawy."
              : "Po starcie każdy otrzyma tajną rolę i własne informacje. Prowadzący steruje dowodami i tempem śledztwa.",
        }
      : GAME_LOBBY[room.game_slug] ?? {
          theme: "",
          title: "Zbierz ekipę i zaczynamy.",
          copy: "Każdy wpisuje ten sam kod na stronie głównej platformy. Uczestnicy pojawiają się tutaj automatycznie.",
        };

  return (
    <main className={`room-shell room-shell-live ${lobby.theme}`}>
      <div className="room-live-container">
        <header className="room-live-header">
          <div>
            <span className="room-kicker">{isFinishedAkta ? "SPRAWA ZAKOŃCZONA" : "POCZEKALNIA"}</span>
            <p>{GAME_LABELS[room.game_slug] ?? room.game_slug}</p>
          </div>

          <div className="compact-room-code">
            <small>KOD POKOJU</small>
            <strong className="kod-pokoju">{room.code}</strong>
          </div>
        </header>

        <section className="room-live-title">
          {room.game_slug === "akta-nocy" && (
            <span className="akta-lobby-case">
              {aktaConfig?.case_key === "ostatni-kurs"
                ? "SPRAWA 002 · OSTATNI KURS · N417 ORION"
                : "SPRAWA 001 · APARTAMENT 214 · POUFNE"}
            </span>
          )}
          <h1>{lobby.title}</h1>
          <p>{lobby.copy}</p>
        </section>

        {!isFinishedAkta && (
          <GameLobbyPreparation
            slug={room.game_slug}
            aktaMode={aktaConfig?.play_mode ?? null}
            aktaCase={aktaConfig?.case_key ?? null}
          />
        )}

        {isFinishedAkta ? (
          <AktaFinishedRecovery code={room.code} />
        ) : (
          <LobbyClient code={room.code} />
        )}

        <footer className="room-live-footer">
          <Link href="/">← Wróć do katalogu</Link>
          <span>Pokój wygasa automatycznie po 12 godzinach</span>
        </footer>
      </div>
    </main>
  );
}
