import styles from "@/components/tv/tv.module.css";
import type { TvGame } from "@/lib/tv-games";
import ReferralHostForm from "@/components/referral-host-form";

export default function GameTile({ game, first = false, order }: { game: TvGame; first?: boolean; order?: number }) {
  return (
    <ReferralHostForm mode="tv" className={styles.tileBox} style={{ order }}>
      <input type="hidden" name="game" value={game.key} />
      <button type="submit" data-autofocus={first ? "" : undefined} className={styles.tile}>
        <span className={styles.tileArt} style={{ backgroundImage: `url(${game.art})` }} />
        <strong>{game.title}</strong>
        <span className={styles.sentence}>{game.sentence}</span>
        <span className={styles.badge}>{game.badge}</span>
      </button>
    </ReferralHostForm>
  );
}
