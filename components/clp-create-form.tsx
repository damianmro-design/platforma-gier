"use client";

import { useState } from "react";
import ReferralHostForm from "@/components/referral-host-form";
import { CLP_MODES, CLP_PACKS, type ClpModeKey } from "@/lib/co-wy-na-to-packs";

/** Wybór trybu i paczki. Czas i liczba rund nad formularzem zależą od trybu. */
export default function ClpCreateForm() {
  const [mode, setMode] = useState<ClpModeKey>("szybki");
  const [play, setPlay] = useState<"host" | "auto">("auto");
  const current = CLP_MODES.find((item) => item.key === mode) ?? CLP_MODES[0];

  return (
    <>
      <div className="survey-meta" aria-live="polite">
        <span>⏱ {current.time}</span>
        <span>🎯 {current.rounds}</span>
        <span>👥 4–14 graczy</span>
        <span>⭐ najlepiej 6–10</span>
        <span>🏆 2 drużyny</span>
        <span>{play === "auto" ? "🤖 bez prowadzącego, prowadzi Graś" : "🎤 z prowadzącym"}</span>
      </div>

      <div className="survey-actions">
        <ReferralHostForm>
          <input type="hidden" name="gameSlug" value="co-ludzie-powiedza" />
          <fieldset className="clp-pack-picker clp-mode-picker">
            <legend>Ile macie czasu?</legend>
            {CLP_MODES.map((item) => (
              <label key={item.key}>
                <input
                  type="radio"
                  name="clpMode"
                  value={item.key}
                  checked={mode === item.key}
                  onChange={() => setMode(item.key)}
                />
                <span aria-hidden="true">{item.emoji}</span>
                <strong>{item.label}</strong>
                <small>{item.time}, {item.rounds}</small>
              </label>
            ))}
          </fieldset>
          <fieldset className="clp-pack-picker clp-mode-picker">
            <legend>Kto prowadzi?</legend>
            <label>
              <input type="radio" name="clpPlay" value="auto" checked={play === "auto"} onChange={() => setPlay("auto")} />
              <span aria-hidden="true">🤖</span>
              <strong>Gra bez prowadzącego</strong>
              <small>Grają wszyscy, Graś prowadzi rundy na telefonach</small>
            </label>
            <label>
              <input type="radio" name="clpPlay" value="host" checked={play === "host"} onChange={() => setPlay("host")} />
              <span aria-hidden="true">🎤</span>
              <strong>Gra z prowadzącym</strong>
              <small>+1 osoba nie gra i prowadzi teleturniej na TV</small>
            </label>
          </fieldset>
          <fieldset className="clp-pack-picker">
            <legend>Wybierz paczkę pytań</legend>
            {CLP_PACKS.map((pack) => (
              <label key={pack.key}>
                <input type="radio" name="clpPack" value={pack.key} defaultChecked={pack.key === "miks"} />
                <span aria-hidden="true">{pack.emoji}</span>
                <strong>{pack.label}</strong>
                <small>{pack.hint}</small>
              </label>
            ))}
          </fieldset>
          <button type="submit">Utwórz pokój</button>
        </ReferralHostForm>
        <a href="#jak-gramy">Zobacz zasady</a>
      </div>
    </>
  );
}
