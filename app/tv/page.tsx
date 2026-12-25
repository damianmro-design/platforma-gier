import type { Metadata } from "next";
import { Stage } from "@/components/tv/stage";
import styles from "@/components/tv/tv.module.css";
import { TV_GAMES, TV_LINKS } from "@/lib/tv-games";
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
        {/* Zwykły link, bo pełna strona to osobny widok, a telewizor i tak ładuje ją od nowa. */}
        <a className={styles.full} href="/?wersja=pelna">Pełna wersja strony</a>
      </header>
      <h1 className={styles.choose}>{failed ? "Nie udało się włączyć gry. Wybierz ją jeszcze raz" : "Wybierz grę"}</h1>
      <div className={styles.tiles}>
        {TV_GAMES.map((game, index) => (
          <form key={game.key} action={startTvGame} className={styles.tileBox} style={{ order: index ? 2 : 0 }}>
            <input type="hidden" name="game" value={game.key} />
            <button type="submit" data-autofocus={index === 0 ? "" : undefined} className={styles.tile}>
              <span className={styles.tileArt} style={{ backgroundImage: `url(${game.art})` }} />
              <strong>{game.title}</strong>
              <span className={styles.sentence}>{game.sentence}</span>
              <span className={styles.badge}>{game.badge}</span>
            </button>
          </form>
        ))}
        {/* Na początku gry z jednym telefonem, bo najłatwiej zacząć je całą rodziną. */}
        {TV_LINKS.map((game, index) => (
          <div key={game.href} className={styles.tileBox} style={{ order: index ? 3 : 1 }}>
            <a href={game.href} className={styles.tile}>
              <span className={styles.tileArt} style={{ backgroundImage: `url(${game.art})` }} />
              <strong>{game.title}</strong>
              <span className={styles.sentence}>{game.sentence}</span>
              <span className={styles.badge}>{game.badge}</span>
            </a>
          </div>
        ))}
        <div className={styles.tileBox} style={{ order: 4 }}>
          <a href="/tv/kod" className={styles.tile}>
            <span className={`${styles.tileArt} ${styles.codeArt}`} aria-hidden="true"><i>A</i><i>B</i><i>C</i><i>D</i></span>
            <strong>Mam kod gry</strong>
            <span className={styles.sentence}>Gra powstała już na telefonie.</span>
          </a>
        </div>
      </div>
    </Stage>
  );
}
