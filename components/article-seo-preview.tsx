type Props={slug:string;title:string;seo_title:string;description:string;body_markdown:string;category_slug:string};
export default function ArticleSeoPreview({slug,title,seo_title,description,body_markdown,category_slug}:Props){
 const checks=[
 ["Czytelny adres URL",/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)],
 ["Tytuł artykułu",!!title.trim()],
 ["Tytuł SEO (1–70 znaków)",!!seo_title.trim()&&seo_title.length<=70],
 ["Opis (1–180 znaków)",!!description.trim()&&description.length<=180],
 ["Wybrana kategoria",!!category_slug],
 ["Treść zawiera nagłówek sekcji",/^##\s+\S/m.test(body_markdown)],
 ];
 return <section className="space-y-4 rounded-2xl border border-white/10 p-5">
 <h2 className="text-xl font-bold">Podgląd SEO</h2>
 <div className="rounded-xl bg-white p-4 text-zinc-800 break-words">
 <p className="text-sm">zaGRAj</p><p className="text-xs">zagraj.fun › inspiracje › {slug||"adres-artykulu"}</p>
 <p className="mt-2 text-xl text-blue-800">{seo_title||title||"Tytuł artykułu"}</p>
 <p className="mt-1 text-sm">{description||"Opis artykułu"}</p></div>
 <p className="text-xs text-zinc-400">Podgląd orientacyjny. Google może wyświetlić inny tytuł lub opis.</p>
 <h3 className="font-bold">Lista kontrolna ({checks.filter(c=>c[1]).length}/{checks.length})</h3>
 <ul className="space-y-2 text-sm">{checks.map(([label,ok])=><li key={String(label)} className={ok?"text-emerald-300":"text-amber-200"}>{ok?"✓":"○"} {label}</li>)}</ul>
 <p className="text-xs text-zinc-400">Wskazówki redakcyjne, nie ocena pozycji w Google.</p>
 </section>;
}
