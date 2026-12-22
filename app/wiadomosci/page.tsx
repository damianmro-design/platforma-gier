/** Na komputerze: prawa część okna, zanim wybierzesz rozmowę. Na telefonie widać tylko listę czatów. */
export default function MessagesHome() {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <p className="text-5xl">💬</p>
        <h2 className="mt-4 text-xl font-black">Wybierz rozmowę</h2>
        <p className="mt-2 max-w-xs text-sm text-zinc-400">Kliknij czat z listy albo wyszukaj gracza po nazwie, żeby zacząć nową rozmowę.</p>
      </div>
    </div>
  );
}
