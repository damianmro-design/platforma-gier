import type { Metadata } from "next";
import { Stage } from "@/components/tv/stage";
import styles from "@/components/tv/tv.module.css";
import { TV_GAMES } from "@/lib/tv-games";
import { startTvGame } from "./actions";

export const metadata: Metadata = {
  title: "zaGRAj na telewizorze",
  description: "Wybierz grę na telewizorze i połącz telefon kodem QR.",
};

export default async function TvHomePage({ searchParams }: { searchParams: Promise<{ blad?: string }> }) {
  const failed = Boolean((await searchParams).blad);
  return (
    <Stage>
      <header className={styles.home}>
        <img src="/zagraj-logo.webp" alt="zaGRAj" />
        <p>Gry imprezowe dla rodziny i znajomych. Telewizor pokazuje grę, a sterujecie telefonem.</p>
      </header>
      <h1 className={styles.choose}>{failed ? "Nie udało się włączyć gry. Wybierz ją jeszcze raz" : "Wybierz grę"}</h1>
      <div className={styles.tiles}>
        {TV_GAMES.map((game, index) => (
          <form key={game.key} action={startTvGame} className={styles.tileBox}>
            <input type="hidden" name="game" value={game.key} />
            <button type="submit" data-autofocus={index === 0 ? "" : undefined} className={styles.tile} style={{ background: game.color, color: game.ink }}>
              <strong>{game.title}</strong>
              <span>{game.players}</span>
              <span>{game.phones}</span>
            </button>
          </form>
        ))}
        <div className={styles.tileBox}>
          <a href="/tv/kod" className={`${styles.tile} ${styles.tileCode}`}>
            <strong>Mam kod gry</strong>
            <span>Pokój powstał już na telefonie</span>
          </a>
        </div>
      </div>
      {/* Zwykły link, bo pełna strona to osobny widok, a telewizor i tak ładuje ją od nowa. */}
      <a className={styles.full} href="/?wersja=pelna">Pełna wersja strony</a>
    </Stage>
  );
}
