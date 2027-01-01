// Ukrywanie kodu pokoju na czas transmisji. Ustawienie zostaje tylko w tej przeglądarce.
export const HIDE_CODE_KEY = "zagraj_ukryj_kod";
export const HIDE_CODE_ATTRIBUTE = "data-ukryj-kod";

// Czysty ES5, uruchamiany przed pierwszym rysowaniem strony (także na starszych telewizorach).
export const HIDE_CODE_SCRIPT = `try{if(localStorage.getItem("${HIDE_CODE_KEY}")==="1")document.documentElement.setAttribute("${HIDE_CODE_ATTRIBUTE}","1")}catch(e){}`;
