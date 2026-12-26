export function showPwaNavigation(pathname: string): boolean;
export function needsLeaveConfirmation(pathname: string): boolean;
export function cleanPwaHistory(value: unknown): string[];
export function rememberPwaPath(history: unknown, pathname: string): string[];
export function previousPwaPath(history: unknown, pathname: string): string;
