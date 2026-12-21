import type { CatalogGame } from "@/lib/zagraj-catalog-defaults";
type Art = CatalogGame["art"];
export default function GameArt({ type }: { type: Art }) {
  if (type === "millionaire") {
    return (
      <div className="relative h-56 overflow-hidden bg-[#05060b]">
        <img
          src="https://polowanienamilionera.pl/media/images/logo-game.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center opacity-95 transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b13] via-[#090b13]/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(circle_at_50%_100%,rgba(251,191,36,.16),transparent_65%)]" />
      </div>
    );
  }

  if (type === "floor") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_22%_18%,rgba(143,85,216,.28),transparent_30%),radial-gradient(circle_at_82%_72%,rgba(80,209,179,.20),transparent_34%),linear-gradient(145deg,#0b0e1b,#151a31_58%,#0b1020)]">
        <div className="absolute inset-0 opacity-30 [background-image:repeating-radial-gradient(ellipse_at_18%_40%,transparent_0_26px,rgba(143,85,216,.32)_27px_28px,transparent_29px_43px),repeating-radial-gradient(ellipse_at_82%_70%,transparent_0_32px,rgba(80,209,179,.24)_33px_34px,transparent_35px_51px)]" />
        <div className="absolute left-[12%] top-[24%] h-2.5 w-2.5 rounded-full bg-[#8f55d8] shadow-[0_0_20px_rgba(143,85,216,.7)]" />
        <div className="absolute right-[15%] bottom-[23%] h-2.5 w-2.5 rounded-full bg-[#50d1b3] shadow-[0_0_20px_rgba(80,209,179,.7)]" />
        <img
          src="https://floor-party.vercel.app/assets/zasieg-logo.svg"
          alt="ZASIĘG"
          className="relative z-10 max-h-[74%] max-w-[82%] object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,.45)] transition duration-500 group-hover:scale-[1.035]"
        />
      </div>
    );
  }

  if (type === "people") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#ffe22e,#ff9f0a)] p-6 text-zinc-950">
        <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full border-[26px] border-white/25" />
        <div className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-pink-500/90" />
        <div className="absolute left-8 top-7 rotate-[-10deg] rounded-full border-4 border-zinc-950 bg-cyan-300 px-3 py-2 text-sm font-black shadow-[4px_4px_0_#18181b]">42%</div>
        <div className="relative rotate-[-2deg] rounded-[2rem] border-4 border-zinc-950 bg-white px-6 py-5 shadow-[9px_9px_0_#18181b] transition duration-300 group-hover:rotate-0">
          <p className="text-center text-3xl font-black uppercase leading-[.88] tracking-[-.07em]">
            Co ludzie<br />powiedzą
          </p>
          <span className="absolute -right-5 -top-5 grid h-12 w-12 place-items-center rounded-full border-4 border-zinc-950 bg-pink-500 text-xl font-black text-white">?!</span>
        </div>
      </div>
    );
  }

  if (type === "agent") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_35%,rgba(34,211,238,.36),transparent_29%),linear-gradient(145deg,#06151e,#063852_58%,#030712)]">
        <div className="absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(90deg,transparent,rgba(34,211,238,.25),transparent)] blur-2xl" />
        <div className="relative">
          <div className="mx-auto h-16 w-24 rounded-t-full bg-black/80 shadow-[0_0_48px_rgba(34,211,238,.38)]" />
          <div className="-mt-1 h-24 w-28 rounded-[50%_50%_18%_18%] bg-black/90" />
          <div className="absolute left-1/2 top-[70px] h-2 w-14 -translate-x-1/2 rounded-full bg-cyan-300/70 blur-[1px]" />
          <span className="absolute -right-8 top-12 grid h-12 w-12 place-items-center rounded-2xl border border-cyan-300/40 bg-cyan-400/15 text-2xl font-black text-cyan-100">?</span>
        </div>
      </div>
    );
  }

  if (type === "crime") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_70%_20%,rgba(251,146,60,.3),transparent_24%),linear-gradient(145deg,#170706,#4a130f_58%,#090404)]">
        <div className="absolute left-[15%] top-[28%] h-2 w-44 rotate-[-8deg] bg-orange-300/70 shadow-[0_0_25px_rgba(253,186,116,.4)]" />
        <div className="rounded-2xl border border-orange-200/20 bg-black/55 px-7 py-5 text-center shadow-2xl backdrop-blur-sm">
          <p className="text-[10px] font-black uppercase tracking-[.32em] text-orange-200/70">ściśle tajne</p>
          <p className="mt-2 font-serif text-4xl font-black text-orange-100">AKTA NOCY</p>
          <p className="mt-2 text-xs text-orange-100/55">sprawa #001</p>
        </div>
      </div>
    );
  }

  if (type === "word") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_30%,rgba(167,139,250,.4),transparent_32%),linear-gradient(145deg,#190b35,#43157a_58%,#111827)]">
        <div className="absolute left-8 top-10 rotate-[-12deg] rounded-xl bg-white px-4 py-2 font-black text-violet-800 shadow-xl">PIZZA</div>
        <div className="absolute right-8 top-14 rotate-[9deg] rounded-xl bg-white px-4 py-2 font-black text-violet-800 shadow-xl">FILM</div>
        <div className="absolute bottom-9 left-1/2 -translate-x-1/2 rotate-[2deg] rounded-xl bg-white px-4 py-2 font-black text-violet-800 shadow-xl">?</div>
        <p className="text-center text-4xl font-black tracking-[-.06em] text-white drop-shadow-xl">
          ZAKRĘCONE<br /><span className="text-violet-200">HASŁO</span>
        </p>
      </div>
    );
  }

  if (type === "duo") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_25%_30%,rgba(244,114,182,.34),transparent_28%),radial-gradient(circle_at_75%_65%,rgba(34,211,238,.28),transparent_30%),linear-gradient(145deg,#250b2f,#4c155b_48%,#083344)]">
        <div className="absolute left-[16%] top-[24%] h-24 w-24 rounded-full border-2 border-pink-200/40 bg-pink-400/10 blur-[.2px]" />
        <div className="absolute right-[15%] bottom-[20%] h-24 w-24 rounded-full border-2 border-cyan-200/40 bg-cyan-400/10 blur-[.2px]" />
        <div className="absolute left-1/2 top-1/2 h-20 w-[2px] -translate-x-1/2 -translate-y-1/2 rotate-[32deg] bg-gradient-to-b from-pink-300 via-white to-cyan-300 opacity-70" />
        <div className="relative z-10 text-center">
          <p className="text-[10px] font-black uppercase tracking-[.34em] text-pink-200/70">DLA DWOJGA</p>
          <p className="mt-2 text-5xl font-black tracking-[-.08em] text-white">TYLKO</p>
          <p className="-mt-2 text-5xl font-black tracking-[-.08em] text-cyan-200">MY</p>
          <div className="mt-4 flex justify-center gap-2 text-[10px] font-black">
            <span className="rounded-full border border-pink-200/20 bg-pink-300/10 px-3 py-1 text-pink-100">JA</span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-white">?</span>
            <span className="rounded-full border border-cyan-200/20 bg-cyan-300/10 px-3 py-1 text-cyan-100">TY</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === "cipher") {
    return (
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(34,211,238,.30),transparent_28%),linear-gradient(145deg,#04111a,#071f2c_55%,#111827)]">
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(103,232,249,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(103,232,249,.18)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="absolute left-8 top-8 rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 font-mono text-xs font-black tracking-[.25em] text-cyan-200">7 4 ? 2</div>
        <div className="absolute right-7 bottom-8 rotate-[6deg] rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 font-mono text-[10px] font-black text-emerald-200">ACCESS?</div>
        <div className="relative z-10 rounded-[1.8rem] border border-cyan-300/20 bg-black/40 px-8 py-6 text-center shadow-[0_0_55px_rgba(34,211,238,.12)] backdrop-blur-sm">
          <p className="font-mono text-[10px] font-black uppercase tracking-[.35em] text-cyan-300/70">MISSION CODE</p>
          <p className="mt-2 text-5xl font-black tracking-[.12em] text-white">SZYFR</p>
          <p className="mt-3 font-mono text-xs font-bold tracking-[.28em] text-cyan-100/70">••• 4 8 2 •••</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-56 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_18%,rgba(251,191,36,.30),transparent_24%),linear-gradient(145deg,#241506,#5a2c08_52%,#28130b)]">
      <div className="absolute left-5 top-8 rotate-[-8deg] rounded-xl border border-amber-200/25 bg-amber-300/10 px-4 py-2 text-xs font-black text-amber-100">1 000</div>
      <div className="absolute right-6 top-10 rotate-[7deg] rounded-xl border border-orange-200/25 bg-orange-300/10 px-4 py-2 text-xs font-black text-orange-100">5 000</div>
      <div className="absolute bottom-7 left-8 rounded-full border border-red-300/25 bg-red-400/15 px-4 py-2 text-[10px] font-black text-red-100">ALL IN</div>
      <div className="relative z-10 text-center">
        <p className="text-[10px] font-black uppercase tracking-[.32em] text-amber-200/70">LICYTACJA</p>
        <p className="mt-2 text-5xl font-black tracking-[-.07em] text-white">VA</p>
        <p className="-mt-2 text-5xl font-black tracking-[-.07em] text-amber-300">BANQUE</p>
        <div className="mx-auto mt-4 h-1.5 w-28 rounded-full bg-gradient-to-r from-yellow-300 via-orange-400 to-red-500 shadow-[0_0_20px_rgba(251,146,60,.5)]" />
      </div>
    </div>
  );
}

