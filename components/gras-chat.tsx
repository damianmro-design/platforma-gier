"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import GrasAvatar from "@/components/gras-avatar";
import { askGras, findGrasGame, grasHello, type GrasReply } from "@/lib/gras-asystent";
import { LEGAL_CONFIG } from "@/lib/legal-config";

type Message = { id: number; from: "me"; text: string } | { id: number; from: "gras"; reply: GrasReply };

// Rozmowa zostaje tylko w tej przeglądarce. Nie wysyłamy jej na serwer.
const STORAGE_KEY = "zagraj_gras_czat_v1";
const KEEP = 60;

function readHistory(): Message[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => item && typeof item.id === "number" &&
      (item.from === "me" ? typeof item.text === "string" : item.from === "gras" && typeof item.reply?.text === "string")) as Message[];
  } catch {
    return [];
  }
}

function writeHistory(messages: Message[]) {
  try {
    if (messages.length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-KEEP)));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Tryb prywatny: rozmowa działa, tylko nie zostanie zapamiętana.
  }
}

function teamMail(question: string, game?: string) {
  const body = `Pytanie do zaGRAj:\n${question}\n\nGra: ${findGrasGame(game)?.name ?? ""}\nKod pokoju: \nO której godzinie: `;
  return `mailto:${LEGAL_CONFIG.contactEmail}?subject=${encodeURIComponent("Pytanie od gracza zaGRAj")}&body=${encodeURIComponent(body)}`;
}

/** Rozmowa z Grasiem. `game` to gra z ekranu, `ask` to pytanie wysyłane od razu po otwarciu. `inGame` otwiera linki w nowej karcie, żeby nikt nie wypadł z pokoju. */
export default function GrasChat({ game, ask, inGame = false }: { game?: string | null; ask?: string | null; inGame?: boolean }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [body, setBody] = useState("");
  const [typing, setTyping] = useState(false);
  const viewport = useRef<HTMLUListElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const nextId = useRef(1);

  function push(list: Message[], items: ({ from: "me"; text: string } | { from: "gras"; reply: GrasReply })[]) {
    const next = [...list, ...items.map((item) => ({ ...item, id: nextId.current++ }) as Message)];
    writeHistory(next);
    return next;
  }

  useEffect(() => {
    const history = readHistory();
    nextId.current = history.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const last = [...history].reverse().find((item) => item.from === "gras");
    const lastGame = last?.from === "gras" ? last.reply.game : undefined;
    let next = history;
    if (ask) next = push(next, [{ from: "me", text: ask }, { from: "gras", reply: askGras(ask, game, last?.from === "gras" ? last.reply : null) }]);
    // Nowa gra na ekranie: Graś wita się w jej sprawie, zamiast odpowiadać o poprzedniej.
    else if (!history.length || (game && findGrasGame(game) && game !== lastGame)) next = push(next, [{ from: "gras", reply: grasHello(game) }]);
    // Historia jest w przeglądarce, więc serwer nie może jej narysować.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages(next);
    return () => window.clearTimeout(timer.current);
  }, [game, ask]);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el || !messages?.length) return;
    // Długą odpowiedź pokazujemy od pytania, a nie od ostatniej linijki.
    const nodes = el.querySelectorAll<HTMLElement>("[data-from]");
    const lastMine = [...nodes].reverse().find((node) => node.dataset.from === "me");
    const target = lastMine && lastMine === nodes[nodes.length - 2] ? lastMine.offsetTop - 12 : el.scrollHeight;
    el.scrollTop = Math.min(target, el.scrollHeight);
  }, [messages, typing]);

  function send(text: string) {
    const question = text.trim().slice(0, 300);
    if (!question || typing || !messages) return;
    const last = [...messages].reverse().find((item) => item.from === "gras");
    const context = last?.from === "gras" && last.reply.game ? last.reply.game : game;
    const asked = push(messages, [{ from: "me", text: question }]);
    setMessages(asked);
    setBody("");
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setMessages(push(asked, [{ from: "gras", reply: askGras(question, context, last?.from === "gras" ? last.reply : null) }]));
      setTyping(false);
    }, 450);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    send(body);
  }

  function clear() {
    writeHistory([]);
    setMessages(push([], [{ from: "gras", reply: grasHello(game) }]));
  }

  const list = messages ?? [];
  const lastReply = [...list].reverse().find((item) => item.from === "gras");
  const chips = !typing && lastReply?.from === "gras" ? lastReply.reply.chips ?? [] : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ul ref={viewport} role="log" aria-label="Rozmowa z Grasiem" tabIndex={0} className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">
        {list.map((message, index) => {
          if (message.from === "me") {
            return (
              <li key={message.id} data-from="me" className="flex justify-end">
                <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-violet-600 px-4 py-2.5 text-[15px] leading-relaxed">{message.text}</p>
              </li>
            );
          }
          const { reply } = message;
          const before = list[index - 1];
          return (
            <li key={message.id} data-from="gras" className="flex items-end gap-2">
              <GrasAvatar size={32} mood={reply.mood} game={findGrasGame(reply.game)?.costume} />
              <div className="max-w-[85%] rounded-3xl rounded-bl-lg bg-white/[.09] px-4 py-2.5 text-[15px] leading-relaxed text-zinc-100">
                <p>{reply.text}</p>
                {reply.steps && (
                  <ol className="mt-2 space-y-2">
                    {reply.steps.map((step, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span aria-hidden="true" className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/30 text-[11px] font-black text-violet-100">{i + 1}</span>
                        <span className="min-w-0">{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {(reply.links || reply.unknown) && (
                  <p className="mt-3 flex flex-wrap gap-2 pb-1">
                    {reply.links?.map((link) => <ReplyLink key={link.href} {...link} newTab={inGame} />)}
                    {reply.unknown && <ReplyLink label="✉️ Napisz e-mail do zespołu" href={teamMail(before?.from === "me" ? before.text : "", reply.game)} />}
                  </p>
                )}
              </div>
            </li>
          );
        })}
        {typing && (
          <li className="flex items-end gap-2">
            <GrasAvatar size={32} mood="idle" />
            <p className="rounded-3xl rounded-bl-lg bg-white/[.09] px-4 py-2.5 text-[15px] text-zinc-300">Graś pisze…</p>
          </li>
        )}
      </ul>

      {chips.length > 0 && (
        <div className="flex max-h-40 shrink-0 flex-wrap gap-2 overflow-y-auto px-3 pb-2 pt-1 sm:px-5" aria-label="Podpowiedzi pytań">
          {chips.map((chip) => (
            <button key={chip} type="button" onClick={() => send(chip)} className="min-h-10 rounded-full border border-violet-300/30 bg-violet-400/10 px-3.5 py-2 text-left text-sm font-bold text-violet-100 transition hover:bg-violet-400/20">
              {chip}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="shrink-0 border-t border-white/10 px-3 pt-3 sm:px-4" style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Wiadomość do Grasia</span>
            <input value={body} onChange={(event) => setBody(event.target.value)} maxLength={300} autoComplete="off" enterKeyHint="send" placeholder="Zapytaj Grasia…" className="w-full rounded-full bg-white/[.08] px-4 py-3 text-base outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-violet-500/60" />
          </label>
          <button type="submit" disabled={!body.trim() || typing || !messages} aria-label="Wyślij" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-violet-600 text-lg text-white disabled:opacity-40">➤</button>
        </div>
        <p className="mt-2 text-center text-xs text-zinc-400">
          Graś to automat. Rozmowa zostaje na tym urządzeniu.{" "}
          <button type="button" onClick={clear} disabled={typing} className="py-1 underline underline-offset-2 hover:text-white">Wyczyść</button>
        </p>
      </form>
    </div>
  );
}

function ReplyLink({ label, href, newTab = false }: { label: string; href: string; newTab?: boolean }) {
  const style = "inline-flex min-h-10 items-center rounded-full bg-white px-4 py-2 text-sm font-black! text-violet-950! transition hover:bg-violet-100";
  return href.startsWith("/") && !newTab
    ? <Link href={href} className={style}>{label}</Link>
    : <a href={href} {...(/^(https:|\/)/.test(href) ? { target: "_blank", rel: "noreferrer" } : {})} className={style}>{label}</a>;
}
