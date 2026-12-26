// Direction keys vary between TV browsers, older remotes and desktop keyboards.
const DIRECTIONS = {
  ArrowLeft: [-1, 0], Left: [-1, 0],
  ArrowRight: [1, 0], Right: [1, 0],
  ArrowUp: [0, -1], Up: [0, -1],
  ArrowDown: [0, 1], Down: [0, 1],
};

const LEGACY_KEYS = { 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown" };

export function directionForKey(key, keyCode) {
  const name = Object.prototype.hasOwnProperty.call(DIRECTIONS, key) ? key : LEGACY_KEYS[keyCode];
  return Object.prototype.hasOwnProperty.call(DIRECTIONS, name) ? DIRECTIONS[name] : null;
}

export function stageScale(width, height, rightInset = 0) {
  return Math.max(0, Math.min((width - Math.max(0, rightInset)) / 1920, height / 1080));
}

export function centerInViewport(box, viewportWidth, viewportHeight) {
  if (box.width <= 0 || box.height <= 0) return null;
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return x >= 0 && x < viewportWidth && y >= 0 && y < viewportHeight ? [x, y] : null;
}

// Spatial navigation ignores DOM order except as a stable tie breaker.
export function pickClosestIndex(centers, currentIndex, direction) {
  if (!centers.length) return -1;
  if (currentIndex < 0 || currentIndex >= centers.length) return 0;
  const [x, y] = centers[currentIndex];
  const [dx, dy] = direction;
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < centers.length; i++) {
    if (i === currentIndex) continue;
    const [itemX, itemY] = centers[i];
    const along = (itemX - x) * dx + (itemY - y) * dy;
    if (along < 4) continue;
    const across = Math.abs((itemX - x) * dy) + Math.abs((itemY - y) * dx);
    const score = along + across * 2;
    if (score < bestScore) { best = i; bestScore = score; }
  }
  return best;
}

// Room codes allow the same alphabet as the on-screen keypad.
export function typedRoomCodeKey(key, keyCode) {
  if (key === "Backspace" || keyCode === 8) return "Backspace";
  let value = typeof key === "string" && key.length === 1 ? key.toUpperCase() : "";
  if (!value && (key === "" || key === undefined || key === "Unidentified")) {
    if (keyCode >= 65 && keyCode <= 90 || keyCode >= 48 && keyCode <= 57) value = String.fromCharCode(keyCode);
    else if (keyCode >= 96 && keyCode <= 105) value = String(keyCode - 96);
  }
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]$/.test(value) ? value : null;
}
