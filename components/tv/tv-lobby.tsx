"use client";

import { useEffect, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { useScreenAwake } from "@/lib/use-zh-room";
import type { TvRules } from "@/lib/tv-games";
import HideCodeToggle from "@/components/hide-code-toggle";
import { QrCode, RulesToRead, Stage, type Qr } from "./stage";
import styles from "./tv.module.css";

type Player = { id: string; display_name: string; avatar: string; ready: boolean };

// Poczekalnia na telewizorze. Gdy gra rusza, przechodzi pod gameHref (jeśli jest podany).
// Gdy wszyscy są gotowi, kody QR ustępują miejsca zasadom, a start czeka na kliknięcie prowadzącego.
export default function TvLobby({ code, title, join, pairing, gameHref, minPlayers = 0, rules }: { code: string; title: string; join?: Qr; pairing: Qr | null; gameHref?: string; minPlayers?: number; rules?: TvRules }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [gone, setGone] = useState(false);
  useScreenAwake();

  useEffect(() => {
    let stopped = false;
    let timer = 0;
    const tick = async () => {
      try {
        const response = await fetch(`/api/pokoj/${code}`, { cache: "no-store" });
        if (response.status === 404) setGone(true);
        if (response.ok) {
          const data = (await response.json()) as { room: { status: string }; players: Player[] };
          setPlayers(data.players);
          if (gameHref && data.room.status === "active") return window.location.assign(gameHref);
        }
      } catch {
        // Kolejna próba za chwilę.
      }
      if (!stopped) timer = window.setTimeout(tick, 2000);
    };
    void tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [code, gameHref]);

  if (!gone && rules && players.length >= minPlayers && players.every((player) => player.ready)) {
    return (
      <Stage>
        <RulesToRead {...rules} footer="Wszyscy gotowi! Po przeczytaniu prowadzący klika start na telefonie." />
      </Stage>
    );
  }

  return (
    <Stage>
      {gone ? (
        <section className={styles.message}>
          <h1>Ta gra już wygasła</h1>
          <a className={styles.link} href="/tv">Wybierz grę</a>
        </section>
      ) : (
        <>
          <header className={styles.header}>
            <strong className={styles.brand}>{title}</strong>
            <span className={styles.headerButtons}>
              {pairing && <a className={styles.small} href="/tv/kod">Mam kod gry</a>}
              <HideCodeToggle className={styles.small} />
              <a className={styles.small} href="/tv">Inna gra</a>
            </span>
          </header>
          {!join && (
            <section className={styles.waiting}>
              <p className={styles.kicker}>Telewizor połączony z grą <span className="kod-pokoju">{code}</span></p>
              <h1 className={styles.pairingTitle}>{players.length ? "Zaraz zaczynamy" : "Prowadzący wpisuje imiona na telefonie"}</h1>
              <p className={styles.note}>{players.length ? "Gra ruszy, gdy wszyscy klikną „Gotowy”." : "Pozostali odkładają telefony i patrzą tutaj. Gra pojawi się sama."}</p>
            </section>
          )}
          <section className={join ? styles.lobby : styles.lobbyEmpty}>
            {pairing && (
              <div className={styles.lobbyCard}>
                <h1>1. Prowadzący</h1>
                <QrCode qr={pairing} className={`kod-pokoju ${styles.qrLobby}`} label="Kod QR dla prowadzącego" />
                <p>Jedna osoba skanuje ten kod i steruje grą z telefonu.</p>
              </div>
            )}
            {join && <div className={styles.lobbyCard}>
              <h1>2. Gracze</h1>
              <QrCode qr={join} className={`kod-pokoju ${styles.qrLobby}`} label="Kod QR dla graczy" />
              <p>Każdy gracz skanuje ten kod i klika „Gotowy”. Kod gry: <b className={`kod-pokoju ${styles.code}`}>{code}</b></p>
            </div>}
          </section>
          <section className={styles.joined} aria-live="polite">
            {players.length ? players.map((player) => (
              <span key={player.id} className={player.ready ? styles.joinedReady : styles.joinedPlayer}>
                <PartyPlayAvatar id={player.avatar} size={44} />{player.display_name}
              </span>
            )) : join && <span>Czekamy na pierwszego gracza…</span>}
          </section>
        </>
      )}
    </Stage>
  );
}
