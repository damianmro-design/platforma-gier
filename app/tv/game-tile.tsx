import styles from "@/components/tv/tv.module.css";
import type { TvGame } from "@/lib/tv-games";
import { startTvGame } from "./actions";

export default function GameTile({ game, first = false, order }: { game: TvGame; first?: boolean; order?: number }) {
  return (
    <form action={startTvGame} className={styles.tileBox} style={{ WebkitOrder: order == null ? undefined : String(order), order }}>
      <input type="hidden" name="game" value={game.key} />
      <button type="submit" data-autofocus={first ? "" : undefined} className={styles.tile}>
        <span className={styles.tileArt} style={{ backgroundImage: `url(${game.art})` }} />
        <strong>{game.title}</strong>
        <span className={styles.sentence}>{game.sentence}</span>
        <span className={styles.badge}>{game.badge}</span>
      </button>
    </form>
  );
}
