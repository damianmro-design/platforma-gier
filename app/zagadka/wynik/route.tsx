import { renderDailyResult } from "@/lib/daily-result-graphic";

// Grafika wyniku na relację: /zagadka/wynik?n=1&s=3&m=2&ok=1
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const num = (key: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(q.get(key)) || 0)));
  return renderDailyResult({ number: Math.max(1, num("n", 100000)), streak: num("s", 10000), mistakes: num("m", 5), solved: q.get("ok") === "1" });
}
