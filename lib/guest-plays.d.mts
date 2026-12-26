export const GUEST_COOKIE: "zagraj_guest_rooms";
export const GUEST_MAX_AGE: number;
export function parseGuestRooms(value: unknown): string[];
export function guestRoomsLeft(codes: string[], limit: number, isStillLobby: (code: string) => Promise<boolean>): Promise<string[] | null>;
