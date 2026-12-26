"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MenuIcon } from "@/components/nav-icons";

// Rozwijane menu na telefonie: jedna niska belka, linki po dotknięciu ☰.
export default function MobileMenu({ links, hideFrom = "sm:hidden" }: { links: { href: string; label: string; accent?: boolean }[]; hideFrom?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className={hideFrom}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Zamknij menu" : "Otwórz menu"}
        className="grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-white/[.04] text-white"
      >
        <MenuIcon open={open} size={20} />
      </button>
      {open && (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-x-0 top-full bottom-[-100vh] z-40 cursor-default bg-black/50" />
          <nav aria-label="Menu" className="absolute inset-x-0 top-full z-50 border-b border-white/10 bg-[#070918]/98 px-4 py-3 shadow-2xl backdrop-blur-xl">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`block rounded-xl px-3 py-3 text-base font-black transition hover:bg-white/[.06] ${l.accent ? "text-orange-200" : "text-zinc-100"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
