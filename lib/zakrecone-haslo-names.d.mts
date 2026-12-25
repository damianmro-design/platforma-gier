export function checkPlayerNames(
  value: unknown,
  min?: number,
  max?: number,
): { ok: true; names: string[] } | { ok: false; error: string };
