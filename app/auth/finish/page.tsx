"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { readRecoveryLink, RECOVERY_KEY } from "@/lib/password-reset";

export default function AuthFinishPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Kończymy logowanie…");

  useEffect(() => {
    // Czytamy adres, zanim klient logowania usunie z niego dane z e-maila.
    const link = readRecoveryLink(window.location.search, window.location.hash);
    const supabase = createPartyPlayAuthClient();
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get("next");
    const next =
      nextParam?.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : "/profil";

    if (link.session) {
      try { window.sessionStorage.setItem(RECOVERY_KEY, "1"); } catch { /* tryb prywatny */ }
    }

    const finish = async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      const { data, error } = await supabase.auth.getSession();

      if (next === "/nowe-haslo" || link.session) {
        router.replace("/nowe-haslo");
        return;
      }

      if (error || !data.session) {
        setMessage("Nie udało się dokończyć logowania. Wróć do ekranu logowania.");
        return;
      }

      // Google nie przenosi kodu polecenia, więc przypisuje go serwer. Błąd nie może zatrzymać logowania.
      await fetch("/api/account/referral-claim", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        signal: AbortSignal.timeout(3000),
      }).catch(() => undefined);

      router.replace(next);
      router.refresh();
    };

    void finish();
  }, [router]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#050713] p-5 text-white">
      <div className="text-center">
        <span className="text-4xl">✦</span>
        <p className="mt-4 text-sm font-black text-violet-200">{message}</p>
      </div>
    </main>
  );
}
