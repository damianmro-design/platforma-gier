"use client";

import { useEffect, useState } from "react";
import styles from "@/components/tv/tv.module.css";
import { openTvCode } from "../actions";
import { typedRoomCodeKey } from "@/lib/tv-navigation.mjs";

// Te same znaki, z których powstają kody pokojów. Bez mylących O, 0, I i 1.
const KEYS = [..."ABCDEFGHJKLMNPQRSTUVWXYZ23456789"];
const LENGTH = 4;

export default function CodePad({ error }: { error: string }) {
  const [code, setCode] = useState("");
  const press = (key: string) => setCode((current) => (current + key).slice(0, LENGTH));

  useEffect(() => {
    // Działa też z klawiaturą podłączoną do telewizora lub laptopa.
    const type = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const key = typedRoomCodeKey(event.key, event.keyCode);
      if (!key) return;
      event.preventDefault();
      if (key === "Backspace") setCode((current) => current.slice(0, -1));
      else setCode((current) => (current + key).slice(0, LENGTH));
    };
    window.addEventListener("keydown", type);
    return () => window.removeEventListener("keydown", type);
  }, []);

  return (
    <section className={styles.codePage}>
      <div className={styles.codeSide}>
        <h1 className={styles.pairingTitle}>Wpisz kod gry z telefonu</h1>
        <div className={styles.codeSlots} aria-label={`Wpisany kod: ${code || "brak"}`}>
          {Array.from({ length: LENGTH }, (_, index) => <span key={index}>{code[index] ?? ""}</span>)}
        </div>
        {error && <p role="alert" className={styles.codeError}>{error}</p>}
        <form action={openTvCode}>
          <input type="hidden" name="code" value={code} />
          <button type="submit" disabled={code.length < LENGTH} className={styles.link}>Połącz</button>
        </form>
        <a className={styles.textLink} href="/tv">Wróć do wyboru gry</a>
      </div>
      <div className={styles.keys}>
        {KEYS.map((key, index) => (
          <button key={key} type="button" data-autofocus={index === 0 ? "" : undefined} onClick={() => press(key)}>{key}</button>
        ))}
        <button type="button" className={styles.keyWide} onClick={() => setCode(code.slice(0, -1))}>Usuń znak</button>
      </div>
    </section>
  );
}
