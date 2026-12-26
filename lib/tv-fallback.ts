// Czysty ES5: działa także na telewizorach, na których reszta strony się nie uruchamia.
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
document.body.appendChild(box)},1000)})()}`;
