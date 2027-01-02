// Podczas `next build` (compiler.runAfterProductionCompile, przed spakowaniem plików przez Vercel) dokleja do plików strony funkcje, których nie znają starsze telewizory
// (Samsung do 2022 r.). Bez nich Next pokazuje tam pusty ekran. Zwykły <script> nie wystarcza,
// bo pliki strony są "async" i potrafią ruszyć przed nim.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { OLD_TV_SOURCE, writeOldTvScript, writeOldTvStyles } from "./old-tv.mjs";

const MARK = "/*starsze-telewizory*/";
const SHIM = `${MARK}typeof globalThis==="undefined"&&(self.globalThis=self);`;
// ES5, wykonywane raz, tuż przed startem aplikacji.
const POLYFILLS = String.raw`(function(w){
function add(o,n,f){if(o&&!o[n])Object.defineProperty(o,n,{value:f,configurable:true,writable:true})}
function at(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]}
add(Array.prototype,"at",at);
add(Array.prototype,"flat",function(d){d=d===undefined?1:d;return this.reduce(function(r,x){return r.concat(Array.isArray(x)&&d>0?x.flat(d-1):[x])},[])});
add(Array.prototype,"flatMap",function(f,t){return this.map(f,t).flat()});
add(Array.prototype,"includes",function(x){return this.some(function(y){return y===x||(y!==y&&x!==x)})});
add(Object,"entries",function(o){return Object.keys(o).map(function(k){return[k,o[k]]})});
add(Object,"values",function(o){return Object.keys(o).map(function(k){return o[k]})});
add(Object,"fromEntries",function(l){var o={};Array.from(l).forEach(function(e){o[e[0]]=e[1]});return o});
add(Object,"hasOwn",function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
add(Object,"getOwnPropertyDescriptors",function(o){var r={};Object.getOwnPropertyNames(o).forEach(function(k){r[k]=Object.getOwnPropertyDescriptor(o,k)});return r});
add(String.prototype,"replaceAll",function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(b)});
add(String.prototype,"trimEnd",function(){return this.replace(/\s+$/,"")});
add(String.prototype,"trimStart",function(){return this.replace(/^\s+/,"")});
add(String.prototype,"padStart",function(n,s){var v=String(this);s=s||" ";while(v.length<n)v=s+v;return v});
add(Promise,"allSettled",function(l){return Promise.all(Array.from(l).map(function(p){return Promise.resolve(p).then(function(v){return{status:"fulfilled",value:v}},function(e){return{status:"rejected",reason:e}})}))});
add(Promise.prototype,"finally",function(f){return this.then(function(v){return Promise.resolve(f()).then(function(){return v})},function(e){return Promise.resolve(f()).then(function(){throw e})})});
add(w,"queueMicrotask",function(f){Promise.resolve().then(f)});
if(w.NodeList)add(NodeList.prototype,"forEach",Array.prototype.forEach);
if(!w.AbortController){var S=function(){this.aborted=false;this.l=[]};S.prototype={addEventListener:function(t,f){this.l.push(f)},removeEventListener:function(t,f){this.l=this.l.filter(function(g){return g!==f})}};w.AbortController=function(){this.signal=new S()};w.AbortController.prototype.abort=function(){var s=this.signal;if(s.aborted)return;s.aborted=true;s.l.forEach(function(f){f({type:"abort"})})}}
})(window);
`;

// Nazwy plików zależą od doklejanego kodu, więc po jego zmianie przeglądarki nie użyją starych kopii.
export const legacyHashSalt = createHash("sha256").update(SHIM + POLYFILLS + OLD_TV_SOURCE).digest("hex").slice(0, 12);

export function addLegacySupport(distDir) {
  // Lokalnie static/chunks, na Vercel static/immutable/chunks.
  const dir = path.join(distDir, "static");
  let runtimes = 0;
  for (const file of readdirSync(dir, { recursive: true })) {
    const target = path.join(dir, String(file));
    const url = `/_next/static/${String(file).split(path.sep).join("/")}`;
    if (url.startsWith("/_next/static/tv/")) continue;
    if (/\.css$/.test(target)) { writeOldTvStyles(dir, target, url); continue; }
    if (!/(^|[\\/])chunks[\\/].*\.js$/.test(String(file))) continue;
    const code = readFileSync(target, "utf8");
    if (code.startsWith(MARK)) continue;
    const runtime = path.basename(target).startsWith("turbopack-");
    if (runtime) runtimes += 1;
    writeFileSync(target, SHIM + (runtime ? POLYFILLS : "") + code);
    writeOldTvScript(dir, SHIM + code, { url, runtime, polyfills: POLYFILLS });
  }
  if (!runtimes) throw new Error("Nie znaleziono pliku startowego turbopack-*.js: starsze telewizory zobaczą pusty ekran.");
}
