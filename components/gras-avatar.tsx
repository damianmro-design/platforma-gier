import { Gras, type GrasMood } from "@/components/gras";

/** Graś w kółku, żeby pasował do awatarów graczy na czacie i w profilu. */
export default function GrasAvatar({ size = 46, mood = "happy", game = "zagraj" }: { size?: number; mood?: GrasMood; game?: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1b1038] ring-2 ring-violet-400/50"
      style={{ width: size, height: size }}
    >
      <Gras game={game} mood={mood} size={Math.round(size * 0.82)} className="[animation:none]" />
    </span>
  );
}
