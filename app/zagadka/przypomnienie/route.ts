import { DAILY_NAME } from "@/lib/daily-name";

// Codzienne przypomnienie w kalendarzu (plik .ics): /zagadka/przypomnienie?h=19
export function GET(request: Request) {
  const h = Math.min(23, Math.max(0, Math.floor(Number(new URL(request.url).searchParams.get("h")) || 19)));
  const now = new Date();
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(now).replaceAll("-", "");
  const hh = String(h).padStart(2, "0");
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//zaGRAj//Zagadka dnia//PL",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:zagadka-dnia-${day}-${hh}@zagraj.fun`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Warsaw:${day}T${hh}0000`,
    `DTEND;TZID=Europe/Warsaw:${day}T${hh}1000`,
    "RRULE:FREQ=DAILY",
    `SUMMARY:🔥 ${DAILY_NAME} na zaGRAj`,
    "DESCRIPTION:Nowe hasło czeka. Nie przerwij serii! https://www.zagraj.fun/zagadka",
    "URL:https://www.zagraj.fun/zagadka",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${DAILY_NAME} czeka!`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="zagadka-dnia.ics"',
      "Cache-Control": "no-store",
    },
  });
}
