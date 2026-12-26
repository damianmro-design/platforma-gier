export type Direction = readonly [number, number];
export type Center = [number, number];
export function directionForKey(key: string | undefined, keyCode: number): Direction | null;
export function stageScale(width: number, height: number, rightInset?: number): number;
export function centerInViewport(box: { left: number; top: number; width: number; height: number }, viewportWidth: number, viewportHeight: number): Center | null;
export function pickClosestIndex(centers: Center[], currentIndex: number, direction: Direction): number;
export function typedRoomCodeKey(key: string | undefined, keyCode: number): string | null;
