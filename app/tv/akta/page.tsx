import type { Metadata } from "next";
import { Stage } from "@/components/tv/stage";
import styles from "@/components/tv/tv.module.css";
import { TV_GAMES } from "@/lib/tv-games";
import GameTile from "../game-tile";

export const metadata: Metadata = { title: "Akta Nocy na telewizorze | zaGRAj" };

export default function TvAktaPage() {
  return (
    <Stage>
      <section className={styles.cases}>
        <p className={styles.kicker}>Akta Nocy</p>
        <h1 className={styles.pairingTitle}>Wybierz sprawę</h1>
        <div className={styles.caseTiles}>
          {TV_GAMES.filter((game) => game.aktaCase).map((game, index) => (
            <GameTile key={game.key} game={game} first={index === 0} />
          ))}
        </div>
        <a className={styles.textLink} href="/tv">Wróć do wyboru gry</a>
      </section>
    </Stage>
  );
}
