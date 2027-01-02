// Czysty ES5: działa także na telewizorach, na których reszta strony się nie uruchamia.
// Silnik bez klas albo bez CSS grid (Samsung 2015-2018) uruchamia zamiast zwykłych plików kopie z scripts/old-tv.mjs.
// Atrapa TURBOPACK wyłącza zwykłe pliki, a kopiom (TURBOPACK_TV) przekazuje tylko listę startową zapisaną w samej stronie.
// Plansza TV jest ukryta, dopóki aplikacja nie ruszy. Jeśli nie ruszy, zamiast pustego ekranu pokazujemy, co zrobić.
export const TV_FALLBACK_SCRIPT = `typeof globalThis==="undefined"&&(self.globalThis=self);
if(/^\\/(tv|ekran)(\\/|$)/.test(location.pathname)){(function(){
var box=null,waited=0,timer=setInterval(function(){
var stage=document.querySelector("[data-tv-stage]");waited++;
if(stage&&stage.style.visibility!=="hidden"){clearInterval(timer);if(box)box.parentNode.removeChild(box);return}
if(!stage||box||waited<20)return;
box=document.createElement("div");
box.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:99;background:#160c33;color:#fff;font-family:sans-serif;text-align:center;padding:12% 8% 0";
box.innerHTML='<h1 style="margin:0;font-size:44px;line-height:1.2">Gra nie uruchomiła się na tym telewizorze</h1><p style="margin:28px 0 0;font-size:28px;line-height:1.45">Podłącz do niego laptop kablem HDMI i otwórz na laptopie zagraj.fun/tv.<br>Telefon działa wtedy tak samo.</p>';
document.body.appendChild(box)},1000)})()}
(function(){try{Function("'use strict';class A{};return()=>0");if(CSS.supports("display","grid"))return}catch(e){}
self.TURBOPACK={push:function(x){if(!x[0]||!x[0].src)(self.TURBOPACK_TV=self.TURBOPACK_TV||[]).push(x)}};
document.addEventListener("DOMContentLoaded",function(){
var i,n,u,l=document.querySelectorAll('link[rel="stylesheet"][href*="/_next/static/"]'),s=document.querySelectorAll('script[src*="/_next/static/"]');
for(i=0;i<l.length;i++){n=document.createElement("link");n.rel="stylesheet";n.href=l[i].getAttribute("href").replace(/\\/static\\/.*\\//,"/static/tv/");l[i].parentNode.insertBefore(n,l[i].nextSibling)}
for(i=0;i<s.length;i++){if(s[i].hasAttribute("nomodule"))continue;u=s[i].getAttribute("src");n=document.createElement("script");n.async=false;n.src=u.replace(/\\/static\\/.*\\//,"/static/tv/");document.head.appendChild(n)}
})})();`;
