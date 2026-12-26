"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import AccountCard, { AccountError, accountButton, accountInput } from "@/components/account-card";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { checkNewPassword, newPasswordError, readRecoveryLink, RECOVERY_KEY } from "@/lib/password-reset";

type View = "checking" | "form" | "expired" | "done";

export default function NewPasswordPage() {
  const [view, setView] = useState<View>("checking");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const token = useRef<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const link = readRecoveryLink(window.location.search, window.location.hash);
    if (link.token) {
      // Kod zużywamy dopiero przy zapisie, bo skanery poczty same otwierają linki.
      token.current = link.token;
      window.history.replaceState(null, "", "/nowe-haslo");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setView("form");
      return;
    }

    let allowed = link.session;
    try { allowed ||= window.sessionStorage.getItem(RECOVERY_KEY) === "1"; } catch { /* tryb prywatny */ }
    // Samo zalogowanie nie wystarcza: hasło zmienia tylko ktoś, kto przyszedł z e-maila.
    if (link.failed || !allowed) { setView("expired"); return; }
    void createPartyPlayAuthClient().auth.getSession().then(({ data }) => setView(data.session ? "form" : "expired"));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const problem = checkNewPassword(password, repeated);
    setError(problem);
    if (problem) return;

    setBusy(true);
    try {
      const { auth } = createPartyPlayAuthClient();
      if (token.current) {
        const { error: badLink } = await auth.verifyOtp({ token_hash: token.current, type: "recovery" });
        if (badLink) {
          // Brak internetu nie unieważnia linku.
          if (badLink.status && badLink.status < 500 && badLink.status !== 429) setView("expired");
          else setError(newPasswordError({}));
          return;
        }
        token.current = null;
        try { window.sessionStorage.setItem(RECOVERY_KEY, "1"); } catch { /* tryb prywatny */ }
      }
      const { error: failed } = await auth.updateUser({ password });
      if (failed) { setError(newPasswordError(failed)); return; }
      try { window.sessionStorage.removeItem(RECOVERY_KEY); } catch { /* tryb prywatny */ }
      // Ktoś mógł znać stare hasło, więc wylogowujemy pozostałe urządzenia.
      await auth.signOut({ scope: "others" }).catch(() => {});
      setPassword("");
      setRepeated("");
      setView("done");
    } catch {
      setError(newPasswordError({}));
    } finally {
      setBusy(false);
    }
  }

  if (view === "checking") return <AccountCard title="Nowe hasło"><p role="status" className="mt-4 text-zinc-300">Sprawdzamy link…</p></AccountCard>;

  if (view === "expired") {
    return (
      <AccountCard title="Ten link już nie działa">
        <p className="mt-4 leading-7 text-zinc-300">Link z e-maila działa tylko raz i przez ograniczony czas. Zamów nowy, to chwila.</p>
        <Link href="/nie-pamietam-hasla" className={`mt-6 ${accountButton}`}>Wyślij nowy link</Link>
      </AccountCard>
    );
  }

  if (view === "done") {
    return (
      <AccountCard title="Hasło zmienione">
        <p role="status" className="mt-4 leading-7 text-zinc-300">Możesz grać dalej, już Cię zalogowaliśmy. Na innych urządzeniach zaloguj się nowym hasłem.</p>
        <Link href="/profil" className={`mt-6 ${accountButton}`}>Przejdź do profilu</Link>
      </AccountCard>
    );
  }

  const type = visible ? "text" : "password";
  return (
    <AccountCard title="Ustaw nowe hasło">
      <p className="mt-3 leading-7 text-zinc-300">Co najmniej 8 znaków. To samo hasło zadziała też w Polowaniu na Milionera.</p>
      <form onSubmit={save} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-zinc-300">Nowe hasło</span>
          <input type={type} required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={accountInput} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-zinc-300">Powtórz hasło</span>
          <input type={type} required minLength={8} autoComplete="new-password" value={repeated} onChange={(event) => setRepeated(event.target.value)} className={accountInput} />
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm font-bold text-zinc-300">
          <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="h-5 w-5 accent-violet-500" />
          Pokaż hasło
        </label>
        {error && <AccountError>{error}</AccountError>}
        <button type="submit" disabled={busy} className={accountButton}>{busy ? "Zapisuję…" : "Zapisz hasło"}</button>
      </form>
    </AccountCard>
  );
}
