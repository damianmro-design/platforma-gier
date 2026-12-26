import type { Metadata } from "next";
import { Stage } from "@/components/tv/stage";
import styles from "@/components/tv/tv.module.css";
import { TV_GAMES, TV_LINKS } from "@/lib/tv-games";
import GameTile from "./game-tile";

export const metadata: Metadata = {
  title: "zaGRAj na telewizorze",
  description: "Wybierz grę na telewizorze i połącz telefon kodem QR.",
};

// Na telewizorze nie logujemy się pilotem: grę zakłada telefon, a telewizor dołącza kodem.
function tvHeading(error?: string) {
  if (!error) return "Wybierz grę";
  if (error === "guest-limit") return "To już wszystkie gry bez konta. Załóż darmowe konto na telefonie i zacznij tam grę, a tutaj wybierz „Mam kod gry”";
  if (error === "login-required") return "Załóż tę grę na telefonie po zalogowaniu, a tutaj wybierz „Mam kod gry”";
  if (error === "game-locked") return "Ta gra czeka na odblokowanie w Twoim profilu. Wybierz inną albo „Mam kod gry”";
  return "Nie udało się włączyć gry. Wybierz ją jeszcze raz";
}

export default async function TvHomePage({ searchParams }: { searchParams: Promise<{ blad?: string }> }) {
  const error = (await searchParams).blad;
  return (
    <Stage>
      <header className={styles.home}>
        <img src="/zagraj-logo.webp" alt="zaGRAj" />
        <p>Gry imprezowe dla rodziny i znajomych. Telewizor pokazuje grę, a sterujecie telefonem.</p>
      </header>
      <h1 className={styles.choose}>{tvHeading(error)}</h1>
      <div className={styles.tiles}>
        {TV_GAMES.filter((game) => !game.aktaCase).map((game, index) => (
          <GameTile key={game.key} game={game} first={index === 0} order={index ? 2 : 0} />
        ))}
        <div className={styles.tileBox} style={{ order: 3 }}>
          <a href="/tv/akta" className={styles.tile}>
            <span className={styles.tileArt} style={{ backgroundImage: "url(/tv/akta-nocy.webp)" }} />
            <strong>Akta Nocy</strong>
            <span className={styles.sentence}>Śledztwo, w którym sprawca siedzi wśród Was.</span>
            <span className={styles.badge}>5–12 osób i prowadzący, każdy z telefonem</span>
          </a>
        </div>
        {/* Na początku gry z jednym telefonem, bo najłatwiej zacząć je całą rodziną. */}
        {TV_LINKS.map((game, index) => (
          <div key={game.href} className={styles.tileBox} style={{ order: index ? 4 : 1 }}>
            <a href={game.href} className={styles.tile}>
              <span className={styles.tileArt} style={{ backgroundImage: `url(${game.art})` }} />
              <strong>{game.title}</strong>
              <span className={styles.sentence}>{game.sentence}</span>
              <span className={styles.badge}>{game.badge}</span>
            </a>
          </div>
        ))}
        <div className={styles.tileBox} style={{ order: 5 }}>
          <a href="/tv/kod" className={styles.tile}>
            <span className={`${styles.tileArt} ${styles.codeArt}`} aria-hidden="true"><i>A</i><i>B</i><i>C</i><i>D</i></span>
            <strong>Mam kod gry</strong>
            <span className={styles.sentence}>Gra powstała już na telefonie.</span>
          </a>
        </div>
      </div>
      {/* Link stoi na końcu, bo część telewizorów zaznacza na starcie pierwszy element strony. */}
      <a className={styles.full} href="/?wersja=pelna">Pełna wersja strony</a>
    </Stage>
  );
}
