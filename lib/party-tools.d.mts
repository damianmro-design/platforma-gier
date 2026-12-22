export const CHARADES: string[];
export function shuffle<T>(items: T[], random?: () => number): T[];
export function parseNames(value: string): string[];
export function splitTeams(names: string[]): [string[], string[]];
export function bingoItems(newYear: boolean): string[];
export function bingoBoards(newYear: boolean, count?: number, random?: () => number): string[][];
export function isNewYearSeason(date: Date): boolean;
