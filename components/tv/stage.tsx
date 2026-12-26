"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import styles from "./tv.module.css";
import { centerInViewport, directionForKey, pickClosestIndex, stageScale, type Center } from "@/lib/tv-navigation.mjs";

export type Qr = { path: string; size: number };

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

// Limit navigation to the current stage and skip elements covered by an overlay.
function focusTargets(stage: HTMLElement) {
  const elements: HTMLElement[] = [];
  const centers: Center[] = [];
  for (const item of Array.from(stage.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]"))) {
    if (item.tabIndex < 0 || item.getAttribute("aria-disabled") === "true" || item.closest("[hidden], [aria-hidden='true'], [inert]")) continue;
    const style = window.getComputedStyle(item);
    if (style.visibility !== "visible" || style.display === "none") continue;
    const center = centerInViewport(item.getBoundingClientRect(), window.innerWidth, window.innerHeight);
    if (!center) continue;
    const hit = document.elementFromPoint(center[0], center[1]);
    if (!hit || !item.contains(hit)) continue;
    elements.push(item);
    centers.push(center);
  }
  return { elements, centers };
}

function moveFocus(event: KeyboardEvent, stage: HTMLElement) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
  const direction = directionForKey(event.key, event.keyCode);
  if (!direction) return;
  const { elements, centers } = focusTargets(stage);
  if (!elements.length) return;
  event.preventDefault();
  const current = elements.indexOf(document.activeElement as HTMLElement);
  const next = pickClosestIndex(centers, current, direction);
  if (next >= 0) elements[next].focus();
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
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fit = () => setScale(stageScale(window.innerWidth, window.innerHeight, rightInset));
    const onKey = (event: KeyboardEvent) => {
      if (stageRef.current) moveFocus(event, stageRef.current);
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKey);
    };
  }, [rightInset]);
  const ready = scale > 0;
  useEffect(() => {
    // Ukryty element nie przyjmie fokusu, więc pierwszy przycisk zaznaczamy dopiero po ustaleniu skali.
    if (ready) stageRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [ready]);
  return (
    <main className={styles.screen} style={rightInset ? { right: rightInset } : undefined}>
      <div
        className={styles.stage}
        ref={stageRef}
        data-tv-stage
        style={{
          transform: `translate(-50%, -50%) scale(${scale})`,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </main>
  );
}
