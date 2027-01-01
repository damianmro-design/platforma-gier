"use client";

import { useRef, useState } from "react";
import { pageview } from "@vercel/analytics";
import { grasSvg } from "@/components/gras";
import { GRAS_COSTUMES } from "@/lib/gras-costumes";

const W = 1080;
const H = 1350;
const INK = "#141029";

type Props = {
  /** Slug gry, wybiera strój Grasia. */
  game: string;
  gameTitle: string;
  /** Duży napis na obrazku, np. „87%”. */
  score: string;
  /** Napis nad wynikiem i tytuł wyniku pod Grasiem. */
  label: string;
  headline: string;
  /** Tekst wiadomości, bez linku. */
  text: string;
  /** Ścieżka strony gry, np. „/gry/tylko-my”. */
  path: string;
  background: string;
  /** Pytanie do kolejnej ekipy na dole obrazka. */
  challenge: string;
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

/** Obrazek z wynikiem powstaje na urządzeniu gracza. Nic nie trafia na serwer. */
async function drawCard(props: Props, font: string) {
  const costume = GRAS_COSTUMES[props.game];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="524" viewBox="-10 -6 270 262">${grasSvg(costume, "happy")}</svg>`;
  const gras = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Brak canvas");
  const line = (value: string, y: number, size: number, weight = 900) => {
    let px = size;
    do {
      c.font = `${weight} ${px}px ${font}`;
      px -= 2;
    } while (c.measureText(value).width > 940 && px > 24);
    c.fillText(value, W / 2, y);
  };
  c.fillStyle = props.background;
  c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.fillStyle = INK;
  line(props.gameTitle, 170, 110);
  line(props.label, 290, 48, 700);
  line(props.score, 530, 270);
  c.drawImage(gras, W / 2 - 235, 575, 470, 456);
  line(props.headline, 1140, 70);
  line(`${props.challenge} zagraj.fun`, 1260, 54);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Brak obrazka");
  return new File([blob], `wynik-${props.game}.png`, { type: "image/png" });
}

export default function WyslijWynik(props: Props) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<File | null>(null);

  async function send() {
    // „od=wynik” pozwala policzyć wejścia z wysłanego wyniku (components/wejscie-z-wyniku.tsx).
    const url = `${window.location.origin}${props.path}?od=wynik`;
    setBusy(true);
    setStatus("");
    try {
      file.current ??= await drawCard(props, getComputedStyle(document.body).fontFamily).catch(() => null);
      const card = file.current;
      if (typeof navigator.share === "function") {
        const withFile = card && navigator.canShare?.({ files: [card] });
        await navigator.share(withFile ? { files: [card], text: `${props.text} ${url}` } : { title: props.gameTitle, text: props.text, url });
      } else {
        if (card) {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(card);
          link.download = card.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
        }
        await navigator.clipboard.writeText(`${props.text} ${url}`);
        setStatus("Obrazek pobrany, tekst skopiowany. Wklej w rozmowie.");
      }
      // Darmowy plan nie ma własnych zdarzeń, więc liczymy wysłania jako odsłonę. Bez imion i wyniku.
      const path = `/wynik-wyslany/${props.game}`;
      pageview({ route: path, path });
    } catch (error) {
      const name = (error as Error).name;
      if (name === "AbortError") return;
      setStatus(name === "NotAllowedError" ? "Obrazek gotowy. Naciśnij jeszcze raz." : `Nie udało się. Wyślij link: zagraj.fun${props.path}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={send}
        disabled={busy}
        className="w-full cursor-pointer rounded-2xl bg-[#fbd84c] px-6 py-4 text-base font-black! text-[#14110a]! transition hover:bg-[#ffe780] disabled:opacity-70 sm:w-auto"
      >
        {busy ? "Przygotowuję…" : "Wyślij wynik znajomym"}
      </button>
      <p role="status" className="mt-2 min-h-6 text-sm font-bold text-cyan-200">{status}</p>
    </div>
  );
}
