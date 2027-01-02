"use client";

import { type ReactNode, useEffect, useState } from "react";
import styles from "./tv.module.css";

export type Qr = { path: string; size: number };

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

export function QrCode({ qr, className, label = "Kod QR do połączenia telefonu" }: { qr: Qr; className: string; label?: string }) {
  return (
    <svg
      className={`${styles.qr} ${className}`}
      viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <rect x="-3" y="-3" width={qr.size + 6} height={qr.size + 6} fill="#fff" />
      <path d={qr.path} fill="#170b36" />
    </svg>
  );
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

// Strzałki pilota przechodzą do najbliższego przycisku w danym kierunku. OK naciska go sam z siebie.
function moveFocus(event: KeyboardEvent) {
  const direction = ARROWS[event.key];
  if (!direction) return;
  const items = [...document.querySelectorAll<HTMLElement>("main button:not(:disabled), main a[href]")];
  if (!items.length) return;
  event.preventDefault();
  const current = document.activeElement as HTMLElement | null;
  if (!current || !items.includes(current)) return items[0].focus();

  const center = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  const [x, y] = center(current);
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const item of items) {
    if (item === current) continue;
    const [itemX, itemY] = center(item);
    const along = (itemX - x) * direction[0] + (itemY - y) * direction[1];
    if (along < 4) continue;
    const across = Math.abs((itemX - x) * direction[1]) + Math.abs((itemY - y) * direction[0]);
    if (along + across * 2 < bestScore) {
      best = item;
      bestScore = along + across * 2;
    }
  }
  best?.focus();
}

export function RulesToRead({ steps, win, footer }: { steps: string[]; win: string; footer: string }) {
  return (
    <section className={styles.rules}>
      <h1>Zanim zaczniecie grę, przeczytaj te zasady na głos</h1>
      <ol>
        {steps.map((step, index) => <li key={step}><b>{index + 1}</b><span>{step}</span></li>)}
      </ol>
      <p className={styles.rulesWin}>{win}</p>
      <p className={styles.rulesFooter}>{footer}</p>
    </section>
  );
}

// Plansza ma stały rozmiar i skaluje się w całości, więc układ jest taki sam na każdym telewizorze.
export function Stage({ children, rightInset = 0 }: { children: ReactNode; rightInset?: number }) {
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const fit = () => setScale(Math.min((window.innerWidth - rightInset) / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT));
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("keydown", moveFocus);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", moveFocus);
    };
  }, [rightInset]);
  const ready = scale > 0;
  useEffect(() => {
    // Ukryty element nie przyjmie fokusu, więc pierwszy przycisk zaznaczamy dopiero po ustaleniu skali.
    if (ready) document.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [ready]);
  return (
    <main className={styles.screen} style={rightInset ? { right: rightInset } : undefined}>
      <div
        className={styles.stage}
        data-tv-stage
        style={{
          WebkitTransform: `translate(-50%, -50%) scale(${scale})`, // telewizory sprzed 2017 r.
          transform: `translate(-50%, -50%) scale(${scale})`,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </main>
  );
}
