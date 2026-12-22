import GameArt from "@/components/game-art";
import type { CatalogGame } from "@/lib/zagraj-catalog-defaults";
import { gameMediaUrl } from "@/lib/zagraj-media";

export type EveningCoverData = Pick<CatalogGame, "art" | "coverPath">;

// Okładka gry pomniejszona do małych kart, żeby napisy nie były ucięte.
export default function EveningCover({ game, small = false, fill = false }: { game?: EveningCoverData; small?: boolean; fill?: boolean }) {
  const cover = gameMediaUrl(game?.coverPath);
  return (
    <div aria-hidden="true" className={`relative overflow-hidden bg-[#151a31] ${small ? "h-[5.6rem] sm:h-[9.8rem]" : fill ? "h-56 md:h-full md:min-h-56" : "h-56"}`}>
      {cover
        // eslint-disable-next-line @next/next/no-img-element
        ? <img loading="lazy" src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
        : game && <div className={small ? "w-[250%] origin-top-left scale-40 sm:w-[142.86%] sm:scale-70" : fill ? "h-full *:h-full!" : ""}><GameArt type={game.art} /></div>}
    </div>
  );
}
