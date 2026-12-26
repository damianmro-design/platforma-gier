import Link from "next/link";
import type { ReactNode } from "react";

export const accountInput = "w-full rounded-2xl border border-white/15 bg-black/25 px-4 py-4 text-base font-bold outline-none transition focus:border-violet-300/60";
export const accountButton = "flex min-h-14 w-full items-center justify-center rounded-2xl bg-violet-600 px-4 text-base font-black text-white transition hover:bg-violet-500 disabled:opacity-50";

/** Karta ekranów konta: ten sam układ co logowanie. */
export default function AccountCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#050713] px-5 py-10 text-white">
      <section className="mx-auto max-w-md">
        <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-bold text-zinc-400 transition hover:text-white">← Wróć do logowania</Link>
        <div className="mt-5 rounded-[2rem] border border-white/10 bg-[#0a0d1c] p-6 shadow-2xl sm:p-8">
          <p className="text-sm font-bold text-violet-300">Konto zaGRAj</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
          {children}
        </div>
      </section>
    </main>
  );
}

export function AccountError({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-sm font-bold leading-6 text-red-200">{children}</p>;
}
