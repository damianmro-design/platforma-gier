"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import AccountCard, { AccountError, accountButton, accountInput } from "@/components/account-card";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { RESET_EMAIL_KEY, resetRequestError } from "@/lib/password-reset";

const WAIT_SECONDS = 60;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    // Adres wpisany przed chwilą na ekranie logowania.
    try {
      const typed = window.sessionStorage.getItem(RESET_EMAIL_KEY);
      window.sessionStorage.removeItem(RESET_EMAIL_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (typed) setEmail(typed);
    } catch { /* tryb prywatny */ }
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function send(address: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: failed } = await createPartyPlayAuthClient().auth.resetPasswordForEmail(address, {
        redirectTo: `${window.location.origin}/auth/finish?next=${encodeURIComponent("/nowe-haslo")}`,
      });
      if (failed) setError(resetRequestError(failed));
      else { setSentTo(address); setWait(WAIT_SECONDS); }
    } catch {
      setError(resetRequestError({}));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(email.trim());
  }

  const contact = error && <AccountError>{error} <Link href="/contact" className="underline underline-offset-2">Kontakt</Link></AccountError>;

  if (sentTo) {
    return (
      <AccountCard title="Sprawdź pocztę">
        {/* Nie zdradzamy, czy konto z tym adresem istnieje. */}
        <p role="status" className="mt-4 leading-7 text-zinc-200">
          Jeśli mamy konto z adresem <strong className="text-white [overflow-wrap:anywhere]">{sentTo}</strong>, za chwilę dostaniesz link do ustawienia nowego hasła.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">
          <li>Nie ma wiadomości? Zajrzyj do spamu i zakładki Oferty.</li>
          <li>Konto założone przez Google? Możesz po prostu wejść przez Google.</li>
        </ul>
        <div className="mt-6 space-y-3">
          {contact}
          <button type="button" disabled={busy || wait > 0} onClick={() => void send(sentTo)} className={accountButton}>
            {busy ? "Wysyłam…" : wait > 0 ? `Wyślij ponownie za ${wait} s` : "Wyślij ponownie"}
          </button>
          <button type="button" onClick={() => { setSentTo(""); setError(""); }} className="min-h-12 w-full rounded-2xl border border-white/15 px-4 text-sm font-bold transition hover:bg-white/5">Wpisz inny adres</button>
        </div>
      </AccountCard>
    );
  }

  return (
    <AccountCard title="Nie pamiętasz hasła?">
      <p className="mt-3 leading-7 text-zinc-300">Wpisz e-mail, na który masz konto. Wyślemy Ci link do ustawienia nowego hasła.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-zinc-300">E-mail</span>
          <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={accountInput} />
        </label>
        {contact}
        <button type="submit" disabled={busy} className={accountButton}>{busy ? "Wysyłam…" : "Wyślij link"}</button>
      </form>
    </AccountCard>
  );
}
