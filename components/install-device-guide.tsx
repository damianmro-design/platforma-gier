"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { detectInstallDevice, type InstallDevice } from "@/lib/install-device.mjs";
import PwaInstallAction from "@/components/pwa-install";

const devices = [
  { id: "ios", label: "iPhone / iPad", anchor: "#iphone" },
  { id: "android", label: "Android", anchor: "#android" },
  { id: "computer", label: "Komputer", anchor: "#komputer" },
  { id: "tv", label: "Telewizor", anchor: "#telewizor" },
] as const;

export default function InstallDeviceGuide() {
  const [device, setDevice] = useState<InstallDevice>("unknown");

  useEffect(() => {
    setDevice(detectInstallDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints));
  }, []);

  const recommended = devices.find((item) => item.id === device);
  return (
    <div className="space-y-4">
      {recommended && <p data-testid="recommended-device" data-device={device} className="text-sm font-bold text-violet-100">
        Polecana instrukcja: <a href={recommended.anchor} className="underline underline-offset-4">{recommended.label}</a>
      </p>}
      <nav aria-label="Wybierz urządzenie" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {devices.map((item) => (
          <a key={item.id} href={item.anchor} className={`rounded-xl border px-3 py-3 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-200 ${device === item.id ? "border-violet-300/70 bg-violet-400/20 text-white" : "border-white/15 bg-white/[.04] text-zinc-200 hover:bg-white/10"}`}>
            {item.label}
          </a>
        ))}
      </nav>
      {device === "tv" ? (
        <Link href="/tv" className="inline-flex rounded-2xl bg-violet-600 px-5 py-4 text-sm font-black text-white hover:bg-violet-500">Otwórz tryb telewizora</Link>
      ) : <PwaInstallAction />}
    </div>
  );
}
