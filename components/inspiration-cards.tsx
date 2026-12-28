import Link from "next/link";
import GameArt from "@/components/game-art";
import { gameMediaUrl } from "@/lib/zagraj-media";
import type { ArticleSummary } from "@/lib/zagraj-public-articles-server";
import type { getArticleRecommendations } from "@/lib/zagraj-article-recommendations";

type Game = Awaited<ReturnType<typeof getArticleRecommendations>>["games"][number];

export function GuideCard({a}:{a:ArticleSummary}){
 const quiz=a.slug.includes("teleturniej");
 const party=a.slug.includes("zabawy");
 return <article className="min-w-0">
  <Link href={`/inspiracje/artykul/${a.slug}`} className="group block h-full overflow-hidden rounded-3xl border border-white/10 bg-[#111322] transition hover:border-violet-400">
   <div aria-hidden="true" className={`relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br ${quiz?"from-indigo-700 to-cyan-600":party?"from-fuchsia-700 to-rose-500":"from-violet-700 to-indigo-950"}`}>
    <div className="absolute size-64 rotate-12 rounded-[30%] border-[28px] border-white/10"/>
    <div className="absolute size-44 -rotate-12 rounded-[30%] border-8 border-white/15"/>
    <span className="relative -rotate-6 text-7xl drop-shadow-xl transition group-hover:rotate-0">{quiz?"🎙️":party?"🎉":"🎲"}</span>
   </div>
   <div className="p-5 sm:p-6">
    <time className="text-sm text-violet-300" dateTime={a.published_at}>{new Date(a.published_at).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</time>
    <h2 className="mt-2 text-xl font-black leading-tight">{a.title}</h2>
    <p className="mt-3 text-slate-300">{a.description}</p>
    <span className="mt-5 block font-bold text-cyan-300">Czytaj artykuł →</span>
   </div>
  </Link>
 </article>
}

export function PlayCard({game:g,heading=true}:{game:Game;heading?:boolean}){
 const cover=gameMediaUrl(g.coverPath);
 return <Link href={g.href} className="group my-6 grid overflow-hidden rounded-3xl border border-violet-400/30 bg-[#141528] transition hover:border-cyan-300 sm:grid-cols-[42%_1fr]">
  <div aria-hidden="true" className="relative h-44 overflow-hidden sm:h-full sm:min-h-56">
   {cover?<img loading="lazy" alt="" src={cover} className="absolute inset-0 h-full w-full object-cover"/>:
    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2"><GameArt type={g.art}/></div>}
  </div>
  <div className="self-center p-5">
   {heading?<h3 className="text-xl font-black">{g.title}</h3>:<p className="text-xl font-black">{g.title}</p>}
   <p className="mt-2 text-sm text-slate-200">{g.players} · {g.slug==="akta-nocy"?"75–115 min zależnie od sprawy":g.time}</p>
   <span className="mt-4 inline-block rounded-full bg-cyan-300 px-5 py-3 font-black text-slate-950">Zagraj teraz →</span>
  </div>
 </Link>
}
