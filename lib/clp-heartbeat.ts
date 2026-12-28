import { clpHeartbeat } from "./platform-db";

const lastBeat = new Map<string, number>();

// Telefon odpytuje grę co ok. 2 s, a bazie wystarczy znak życia co 10 s.
export async function beatClpPlayer(code: string, playerToken: string) {
  const now = Date.now();
  const key = `${code}:${playerToken}`;
  if (now - (lastBeat.get(key) ?? 0) < 10_000) return;
  if (lastBeat.size > 5000) lastBeat.clear();
  lastBeat.set(key, now);
  await clpHeartbeat(code, playerToken).catch(() => undefined);
}
