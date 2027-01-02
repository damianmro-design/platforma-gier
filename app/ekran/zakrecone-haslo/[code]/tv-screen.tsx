"use client";

import { useEffect, useRef, useState } from "react";
import { useZhSoundEffects } from "@/app/gra/zakrecone-haslo/[code]/game-client";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { useScreenAwake, useZhRoom } from "@/lib/use-zh-room";
import { ZH_ALPHABET, ZH_VOWELS, ZH_WHEEL_SEGMENTS, type ZhGameState, type ZhLastEvent } from "@/lib/zakrecone-haslo";
import { ZH_ONE_PHONE_RULE, ZH_TV_RULES } from "@/lib/tv-games";
import { beforeFirstSpin, isWheelEvent, rankPlayers, scoreOf } from "@/lib/zakrecone-haslo-view";
import { QrCode, RulesToRead, Stage, type Qr } from "@/components/tv/stage";
import TvLobby from "@/components/tv/tv-lobby";
import styles from "@/components/tv/tv.module.css";

const SPIN_HOLD_MS = 6600;
const LETTERS = [...ZH_ALPHABET.filter((letter) => !ZH_VOWELS.has(letter)), ...ZH_VOWELS];

function PairingSteps() {
  return (
    <ol className={styles.steps}>
      <li><b>1</b><span>Zeskanuj kod aparatem telefonu.</span></li>
      <li><b>2</b><span>Wpisz imiona wszystkich, którzy grają.</span></li>
      <li><b>3</b><span>Kliknij start. Gra pojawi się tutaj.</span></li>
    </ol>
  );
}

function fitPhrase(phrase: string, width: number, height: number) {
  const words = phrase.split(" ");
  for (let tile = 104; tile > 40; tile -= 4) {
    const step = tile + 8;
    const space = tile * 0.55;
    let rows = 1;
    let used = 0;
    let fits = true;
    for (const word of words) {
      const wordWidth = [...word].length * step + space;
      if (wordWidth > width) fits = false;
      if (used && used + wordWidth > width) {
        rows += 1;
        used = wordWidth;
      } else {
        used += wordWidth;
      }
    }
    if (fits && rows * (tile * 1.25 + 14) <= height) return tile;
  }
  return 40;
}

function Phrase({ phrase, width, height }: { phrase: string; width: number; height: number }) {
  const tile = fitPhrase(phrase, width, height);
  return (
    <div className={styles.phrase} style={{ width, minHeight: height, fontSize: tile * 0.74 }}>
      {phrase.split(" ").map((word, wordIndex) => (
        <span key={wordIndex} className={styles.word} style={{ marginLeft: tile * 0.27, marginRight: tile * 0.27 }}>
          {[...word].map((character, index) => {
            const hidden = character === "□";
            const letter = hidden || /[A-ZĄĆĘŁŃÓŚŹŻ]/i.test(character);
            return (
              <span
                key={index}
                className={hidden ? styles.tileHidden : letter ? styles.tileOpen : styles.tileSign}
                style={{ width: letter ? tile : tile * 0.6, height: tile * 1.25 }}
              >
                {hidden ? "" : character}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

const WHEEL_COLORS = ["#7c3aed", "#e0368c", "#0e8fb3", "#e2711d"];
const SEGMENT = 360 / ZH_WHEEL_SEGMENTS.length;

function segmentPath(index: number) {
  const point = (degrees: number) => {
    const radians = ((degrees - 90) * Math.PI) / 180;
    return `${(300 + 290 * Math.cos(radians)).toFixed(2)} ${(300 + 290 * Math.sin(radians)).toFixed(2)}`;
  };
  return `M300 300L${point((index - 0.5) * SEGMENT)}A290 290 0 0 1 ${point((index + 0.5) * SEGMENT)}Z`;
}

function segmentColor(label: string, index: number) {
  if (label === "BANKRUT") return "#0b0616";
  if (label === "PAS") return "#f4f0ff";
  return WHEEL_COLORS[index % WHEEL_COLORS.length];
}

function Wheel({ event, center }: { event: ZhLastEvent; center: string }) {
  const [rotation, setRotation] = useState(0);
  const at = isWheelEvent(event) ? event?.at : null;
  const segment = event?.segmentIndex;

  useEffect(() => {
    if (!at || segment == null) return;
    // Pełne obroty, a potem środek wylosowanego pola dokładnie pod wskaźnikiem.
    setRotation((previous) => {
      const target = (360 - segment * SEGMENT) % 360;
      const current = ((previous % 360) + 360) % 360;
      return previous + 5 * 360 + ((target - current + 360) % 360);
    });
  }, [at, segment]);

  return (
    <div className={styles.wheel}>
      <svg className={styles.wheelDisc} viewBox="0 0 600 600" style={{ WebkitTransform: `rotate(${rotation}deg)`, transform: `rotate(${rotation}deg)` }} aria-hidden="true">
        <circle cx="300" cy="300" r="298" fill="#ffd23f" />
        {ZH_WHEEL_SEGMENTS.map((label, index) => (
          <g key={index}>
            <path d={segmentPath(index)} fill={segmentColor(label, index)} stroke="#170b36" strokeWidth="2" />
            <text
              transform={`rotate(${index * SEGMENT} 300 300) translate(300 92) rotate(90)`}
              fill={label === "PAS" ? "#170b36" : label === "BANKRUT" ? "#ff6b6b" : "#fff"}
              fontSize={label === "BANKRUT" ? 24 : 34}
              fontWeight="800"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {label}
            </text>
          </g>
        ))}
      </svg>
      <div className={styles.pointer} />
      <div className={styles.hub} style={{ fontSize: center.length > 5 ? 30 : 48 }}>{center}</div>
    </div>
  );
}

function describe(event: ZhLastEvent) {
  const name = event?.playerName ?? "Gracz";
  switch (event?.type) {
    case "spin": return `Na kole ${event.label}. Powiedz spółgłoskę na głos!`;
    case "bankrupt": return `Bankrut! ${name} traci punkty z tej rundy.`;
    case "pass": return `Pas! ${name} oddaje kolejkę.`;
    case "letter": return event.correct
      ? `Jest ${event.letter}! Trafień: ${event.count}, punkty: +${event.points}.`
      : `Nie ma litery ${event.letter}. Kolejka przechodzi dalej.`;
    case "vowel": return event.correct
      ? `Jest ${event.letter}! Trafień: ${event.count}.`
      : `Nie ma litery ${event.letter}. Kolejka przechodzi dalej.`;
    case "solve": return event.correct ? "Hasło odgadnięte!" : `${name}: to nie to hasło. Kolejka przechodzi dalej.`;
    case "round_start": return "Nowe hasło. Zakręćcie kołem!";
    default: return "";
  }
}

type Sound = ReturnType<typeof useZhSoundEffects>;

function Board({ game, latest, spinning, sound, onPair }: { game: ZhGameState; latest: ZhGameState; spinning: boolean; sound: Sound; onPair?: () => void }) {
  const active = game.players.find((player) => player.id === (spinning ? latest.lastEvent?.playerId : game.activePlayerId));
  const winner = game.mode === "round_over" ? game.players.find((player) => player.id === game.roundWinnerId) : null;
  const crowded = game.players.length > 8;

  return (
    <>
      <header className={styles.header}>
        <strong className={styles.brand}>Zakręcone Hasło</strong>
        <span className={styles.round}>Runda {game.roundNumber} z {game.puzzleCount}</span>
        <span className={styles.headerButtons}>
          <button type="button" className={styles.small} onClick={() => void (sound.enabled ? sound.disable() : sound.enable())}>
            {sound.enabled ? "Wycisz dźwięk" : "Włącz dźwięk"}
          </button>
          {onPair && <button type="button" className={styles.small} onClick={onPair}>Zmień telefon</button>}
        </span>
      </header>

      <section className={styles.main}>
        <div className={styles.puzzle}>
          <h1 className={styles.category}>{game.category}</h1>
          <Phrase phrase={game.phrase} width={1150} height={330} />
          <div className={styles.letters}>
            {LETTERS.map((letter) => (
              <span key={letter} className={game.usedLetters.includes(letter) ? styles.letterUsed : ZH_VOWELS.has(letter) ? styles.vowel : styles.letter}>
                {letter}
              </span>
            ))}
          </div>
        </div>
        <Wheel event={latest.lastEvent} center={spinning ? "…" : game.wheel?.label ?? "?"} />
      </section>

      <section className={winner ? styles.statusWin : styles.status} aria-live="polite">
        <strong>{winner ? `${winner.displayName} wygrywa rundę!` : `Teraz gra ${active?.displayName ?? "…"}`}</strong>
        <span>
          {winner
            ? onPair ? "Prowadzący włącza dalszą grę na telefonie." : "Za chwilę następne hasło."
            : spinning ? "Koło się kręci…" : describe(game.lastEvent)}
        </span>
      </section>

      <section className={crowded ? `${styles.players} ${styles.crowded}` : styles.players}>
        {game.players.map((player) => (
          <article key={player.id} className={player.id === (winner ?? active)?.id ? styles.playerActive : styles.player}>
            {!crowded && <PartyPlayAvatar id={player.avatar} size={64} />}
            <div className={styles.playerText}>
              <span>{player.displayName}</span>
              <strong>{scoreOf(player)}</strong>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function Results({ code, game, rematch, local = false }: { code: string; game: ZhGameState; rematch: boolean; local?: boolean }) {
  const ranking = rankPlayers(game);
  const winners = ranking.filter((player) => player.place === 1);
  const [next, setNext] = useState<{ code: string; qr: Qr } | null>(null);
  const requested = useRef(false);
  const nextRoom = useZhRoom(`/api/pilot/${next?.code}`, 2000, SPIN_HOLD_MS, Boolean(next));

  useEffect(() => {
    if (!rematch || requested.current) return;
    requested.current = true;
    void fetch(`/api/pilot/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rematch" }),
    })
      .then(async (response) => { if (response.ok) setNext(await response.json()); })
      .catch(() => {});
  }, [code, rematch]);

  useEffect(() => {
    if (next && !local && nextRoom.status === "active") window.location.assign(`/ekran/zakrecone-haslo/${next.code}`);
  }, [next, nextRoom.status, local]);

  return (
    <section className={styles.results}>
      <div className={styles.resultsMain}>
        <p className={styles.kicker}>Koniec gry</p>
        <h1 className={styles.winner}>
          {winners.length > 1 ? "Remis!" : `Wygrywa ${winners[0]?.displayName ?? "…"}`}
        </h1>
        <ol className={ranking.length > 6 ? styles.rankingTwo : styles.ranking}>
          {ranking.map((player) => (
            <li key={player.id} className={player.place === 1 ? styles.rankFirst : undefined}>
              <b>{player.place}</b>
              <span>{player.displayName}</span>
              <strong>{player.score}</strong>
            </li>
          ))}
        </ol>
      </div>
      <aside className={styles.again}>
        <h2>Gracie jeszcze raz?</h2>
        {next && local ? (
          <a className={styles.link} href={`/komputer/${next.code}`} data-autofocus>Zagraj jeszcze raz</a>
        ) : next ? (
          <>
            <QrCode qr={next.qr} className={styles.qrSmall} />
            <p>Zeskanuj nowy kod. Imiona będą już wpisane.</p>
          </>
        ) : local ? (
          <a className={styles.link} href="/gry/zakrecone-haslo">Nowa gra</a>
        ) : (
          <a className={styles.link} href="/tv">Nowa gra</a>
        )}
      </aside>
    </section>
  );
}

// pairing: telewizor sam założył grę i steruje nią jeden telefon.
// Bez pairing: gra powstała na telefonie, a telewizor włączył ją kodem i tylko ją pokazuje.
// local: jeden komputer, plansza po lewej, a sterowanie w panelu po prawej (rightInset).
export default function TvScreen({ code, pairing, local = false, rightInset = 0 }: { code: string; pairing: Qr | null; local?: boolean; rightInset?: number }) {
  const room = useZhRoom(pairing || local ? `/api/pilot/${code}` : `/api/gra/zakrecone-haslo/${code}?display=1`, 1000, SPIN_HOLD_MS);
  const [changingPhone, setChangingPhone] = useState(false);
  useScreenAwake();
  // Dźwięk mieszka tutaj, a nie na planszy, żeby fanfary zagrały też na ekranie wyników.
  const sound = useZhSoundEffects(room.latest);
  const { enable } = sound;
  useEffect(() => { void enable(false); }, [enable]);

  if (room.status === "gone" || room.status === "unpaired") {
    return (
      <Stage>
        <section className={styles.message}>
          <h1>Ta gra już wygasła</h1>
          <a className={styles.link} href="/tv">Wybierz grę</a>
        </section>
      </Stage>
    );
  }

  if (!pairing && !local && !room.game) return <TvLobby code={code} title="Zakręcone Hasło" pairing={null} />;

  return (
    <Stage rightInset={rightInset}>
      {room.game && room.latest ? (
        room.game.mode === "game_over"
          ? <Results code={code} game={room.game} rematch={Boolean(pairing) || local} local={local} />
          : <Board game={room.game} latest={room.latest} spinning={room.spinning} sound={sound} onPair={pairing ? () => setChangingPhone(true) : undefined} />
      ) : local ? (
        <section className={styles.pairing}>
          <div>
            <p className={styles.kicker}>Zakręcone Hasło</p>
            <h1 className={styles.pairingTitle}>Wpiszcie imiona graczy w panelu po prawej</h1>
            <p className={styles.note}>Prowadzący klika na komputerze litery i hasła. Pozostali mówią je na głos i patrzą na ekran.</p>
          </div>
        </section>
      ) : pairing && (
        <section className={styles.pairing}>
          <div>
            <p className={styles.kicker}>Zakręcone Hasło</p>
            <h1 className={styles.pairingTitle}>Połącz jeden telefon i grajcie razem</h1>
            <PairingSteps />
            <p className={styles.note}>Telefon trzyma prowadzący. On też gra. Pozostali mówią litery i hasła na głos.</p>
            <a className={styles.textLink} href="/tv/kod">Mam już kod gry z telefonu</a>
            <a className={styles.textLink} href="/tv">Wybierz inną grę</a>
          </div>
          <QrCode qr={pairing} className={styles.qrBig} />
        </section>
      )}

      {room.latest && beforeFirstSpin(room.latest) && (
        <RulesToRead
          steps={pairing ? [ZH_ONE_PHONE_RULE, ...ZH_TV_RULES.steps] : ZH_TV_RULES.steps}
          win={ZH_TV_RULES.win}
          footer={local ? "Po przeczytaniu zakręćcie kołem w panelu po prawej." : "Po przeczytaniu zakręćcie kołem na telefonie."}
        />
      )}

      {changingPhone && pairing && (
        <section className={styles.overlay}>
          <QrCode qr={pairing} className={styles.qrBig} />
          <div>
            <h1 className={styles.pairingTitle}>Zeskanuj kod nowym telefonem</h1>
            <p className={styles.note}>Gra toczy się dalej od tego samego miejsca, z tymi samymi punktami.</p>
            <button type="button" className={styles.link} autoFocus onClick={() => setChangingPhone(false)}>Wróć do gry</button>
          </div>
        </section>
      )}
      {room.offline && <p className={styles.offline}>Brak połączenia z internetem. Próbujemy ponownie…</p>}
    </Stage>
  );
}
