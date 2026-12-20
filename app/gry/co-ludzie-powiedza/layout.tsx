import GameStructuredData from "@/components/game-structured-data";
import type { ReactNode } from "react";

export default function GameLayout({ children }: { children: ReactNode }) {
  return <><GameStructuredData slug="co-ludzie-powiedza" />{children}</>;
}
