// Rozgrywki gościa bez konta. Cookie pamięta kody założonych pokojów, a nie sam licznik,
// dzięki czemu pokój, który nie wystartował (zły tryb, pomyłka), nie zabiera próby.
// To miękki limit: wyczyszczenie cookies zeruje go. Konto daje pełne zasady.
export const GUEST_COOKIE = "zagraj_guest_rooms";
export const GUEST_MAX_AGE = 365 * 24 * 60 * 60;

export function parseGuestRooms(value) {
  if (typeof value !== "string") return [];
  return [...new Set(value.split(".").filter((code) => /^[A-Z0-9]{4,6}$/.test(code)))].slice(-100);
}

/**
 * Zwraca kody, które nadal liczą się do limitu, albo null, gdy limit jest wykorzystany.
 * Pokoje sprawdzamy dopiero przy pełnym limicie. Błąd odczytu nie może oddać próby.
 */
export async function guestRoomsLeft(codes, limit, isStillLobby) {
  if (codes.length < limit) return codes;
  const lobby = await Promise.all(codes.map((code) => isStillLobby(code).catch(() => false)));
  const used = codes.filter((_, index) => !lobby[index]);
  return used.length < limit ? used : null;
}
