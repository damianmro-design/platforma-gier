import Link from "next/link";
import { SITE_URL } from "@/lib/site-url";
type Crumb={name:string;href:string};
export default function InspirationBreadcrumbs({items}:{items:Crumb[]}){
 const schema={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:items.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:new URL(item.href,SITE_URL).href}))};
 return <>
 <nav aria-label="Ścieżka nawigacji"><ol className="flex flex-wrap items-center gap-2 text-sm">
 {items.map((item,i)=><li key={item.href} className="flex items-center gap-2">
 {i>0&&<span aria-hidden="true">/</span>}
 {i===items.length-1?<span aria-current="page">{item.name}</span>:<Link className="underline" href={item.href}>{item.name}</Link>}
 </li>)}
 </ol></nav>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
 </>;
}
