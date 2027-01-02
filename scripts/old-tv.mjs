// Telewizory Samsung z lat 2015-2018 mają silnik starszy niż zapis, w którym budujemy stronę: najstarsze
// nie znają funkcji strzałkowych, klas ani fetch, a te z 2017 r. (Chrome 47) między innymi Proxy. Dla każdego pliku strony powstaje więc kopia
// w _next/static/tv. Vercel odrzuca publikację, gdy w static/immutable leży plik spoza listy Next, stąd osobny folder.
// Pobierają ją tylko te telewizory (lib/tv-fallback.ts), reszta urządzeń nigdy.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { transformSync } from "@babel/core";
import { transform as transformCss } from "lightningcss";

const require = createRequire(import.meta.url);
const SAFARI_8 = 8 << 16;

// ES5, po bibliotekach, przed startem aplikacji.
const GLUE = String.raw`(function(w,d){
// Nazwa funkcji jest tam tylko do odczytu, a aplikacja ją zmienia dla czytelniejszych błędów.
var define=Object.defineProperty;
try{define(function(){},"name",{value:"a"})}catch(e){Object.defineProperty=function(o,k,x){if(typeof o==="function"&&k==="name")try{return define(o,k,x)}catch(e){return o}return define(o,k,x)}}
if(!w.Proxy)w.Proxy=function(t){return t};
// Odpowiedź fetch z biblioteki nie ma strumienia, którego szuka Next.
if(w.Response&&!("body" in Response.prototype))Object.defineProperty(Response.prototype,"body",{configurable:true,get:function(){
var r=this;if(!r.__body)r.__body=new ReadableStream({start:function(c){return r.arrayBuffer().then(function(b){if(b.byteLength)c.enqueue(new Uint8Array(b));c.close()})}});return r.__body}});
// Pilot i klawiatura: starszy silnik podaje tylko numer klawisza.
if(w.KeyboardEvent&&!("key" in KeyboardEvent.prototype))Object.defineProperty(KeyboardEvent.prototype,"key",{configurable:true,get:function(){
var k=this.keyCode;return{8:"Backspace",9:"Tab",13:"Enter",27:"Escape",32:" ",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown"}[k]||(k>=48&&k<=90?String.fromCharCode(k).toLowerCase():"Unidentified")}});
var E=Element.prototype;
if(!E.matches)E.matches=E.webkitMatchesSelector;
if(!E.closest)E.closest=function(s){var e=this;while(e&&e.nodeType===1){if(e.matches(s))return e;e=e.parentNode}return null};
if(!E.attachShadow)E.attachShadow=function(){return this};
[E,CharacterData.prototype].forEach(function(p){
if(!p.remove)p.remove=function(){if(this.parentNode)this.parentNode.removeChild(this)};
if(!p.replaceWith)p.replaceWith=function(n){if(this.parentNode)this.parentNode.replaceChild(n,this)}});
var A=w.AudioContext||w.webkitAudioContext;
if(A&&!A.prototype.resume){A.prototype.resume=A.prototype.close=function(){return Promise.resolve()}}
// Bez obsługi WebP te same obrazki bierzemy jako JPG, a logo jako PNG.
var probe=new Image();probe.onerror=function(){var swap=function(){
var i,x,l=d.querySelectorAll('[style*=".webp"]');for(i=0;i<l.length;i++){x=l[i].style;x.backgroundImage=x.backgroundImage.replace(/(\/tv\/[^"')]+)\.webp/,"$1.jpg")}
l=d.querySelectorAll('img[src="/zagraj-logo.webp"]');for(i=0;i<l.length;i++)l[i].src="/zagraj-logo.png"};
swap();w.setInterval(swap,1500)};
probe.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
// Formularze akcji wysyłamy jak zwykłe formularze: serwer je obsługuje, a strona ładuje się od nowa.
w.addEventListener("submit",function(e){if(e.target.querySelector('input[name^="$ACTION"]'))e.stopImmediatePropagation()},true);
// Pliki doładowywane w trakcie gry też muszą być w starym zapisie.
["appendChild","insertBefore"].forEach(function(m){var f=Node.prototype[m];Node.prototype[m]=function(n){
if(n&&n.tagName==="SCRIPT"&&n.src&&/\/_next\/static\/(?!tv\/).*\.js/.test(n.src))n.src=n.src.replace(/\/static\/.*\//,"/static/tv/");
if(n&&n.tagName==="LINK"&&n.rel==="stylesheet"&&/\/_next\/static\/(?!tv\/).*\.css/.test(n.href))n.href=n.href.replace(/\/static\/.*\//,"/static/tv/");
return f.apply(this,arguments)}});
})(window,document);
`;

export const OLD_TV_SOURCE = GLUE + readFileSync(new URL(import.meta.url), "utf8");

function libraries() {
  return ["core-js-bundle/minified.js", "whatwg-fetch", "web-streams-polyfill/polyfill/es5", "fast-text-encoding"]
    .map((name) => readFileSync(require.resolve(name), "utf8").replace(/\/\/# sourceMappingURL=.*/g, ""))
    .join("\n;");
}

// Nazwy plików zawierają skrót treści, więc w jednym folderze się nie powtórzą.
function save(staticDir, name, code) {
  mkdirSync(path.join(staticDir, "tv"), { recursive: true });
  writeFileSync(path.join(staticDir, "tv", name), code);
}

// url: adres oryginału. Aplikacja rozpoznaje po nim, który plik właśnie się załadował.
export function writeOldTvScript(staticDir, code, { url, runtime, polyfills }) {
  const own = code.replace(/\bglobalThis\.TURBOPACK\b/g, "globalThis.TURBOPACK_TV").replaceAll("document.currentScript", `({getAttribute:function(){return ${JSON.stringify(url)}}})`);
  const es5 = transformSync(own, {
    configFile: false, babelrc: false, compact: true, comments: false, sourceType: "script",
    presets: [[require.resolve("@babel/preset-env"), { forceAllTransforms: true, modules: false }]],
  }).code;
  save(staticDir, path.posix.basename(url), (runtime ? `${libraries()}\n;${GLUE}${polyfills}` : "") + es5);
}

export function writeOldTvStyles(staticDir, target, url) {
  const { code: raw } = transformCss({
    filename: target, code: readFileSync(target), minify: true, errorRecovery: true,
    targets: { safari: SAFARI_8 },
  });
  // Nieznane „transform” bez przedrostka unieważnia tam całą animację, więc zostaje samo -webkit-transform.
  const code = String(raw).replace(/transition[a-z-]*:[^;}]*-webkit-transform[^;}]*/g, (rule) =>
    rule.replace(/,transform(?=[ ,]|$)(?:\([^)]*\)|[^,(])*/g, ""));
  // Bez zmiennych CSS krój z globals.css przepada, więc podajemy go wprost.
  // Kopia leży w innym folderze, więc względne adresy czcionek i obrazków zamieniamy na pełne.
  const moved = code.replace(/url\((["']?)(?!["']?(?:data:|https?:|\/|#))([^)"']+)/g, (_, quote, file) =>
    `url(${quote}${path.posix.join(path.posix.dirname(url), file)}`);
  save(staticDir, path.posix.basename(url), `${moved}body{font-family:Arial,sans-serif}`);
}
