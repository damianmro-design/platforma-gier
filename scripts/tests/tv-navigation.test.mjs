import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { directionForKey, stageScale, centerInViewport, pickClosestIndex, typedRoomCodeKey } from "../../lib/tv-navigation.mjs";

test("modern and old remote arrow keys map to the same directions", () => {
  for (const [current, old, code, vector] of [
    ["ArrowLeft", "Left", 37, [-1, 0]], ["ArrowUp", "Up", 38, [0, -1]],
    ["ArrowRight", "Right", 39, [1, 0]], ["ArrowDown", "Down", 40, [0, 1]],
  ]) {
    assert.deepEqual(directionForKey(current, 0), vector);
    assert.deepEqual(directionForKey(old, 0), vector);
    assert.deepEqual(directionForKey(undefined, code), vector);
    assert.deepEqual(directionForKey("Unidentified", code), vector);
  }
  assert.equal(directionForKey("Enter", 13), null);
  assert.equal(directionForKey("Backspace", 8), null);
  assert.equal(directionForKey("constructor", 0), null);
});

test("stage scales for common television resolutions and never below zero", () => {
  assert.equal(stageScale(1920, 1080), 1);
  assert.equal(stageScale(1280, 720), 2 / 3);
  assert.equal(stageScale(3840, 2160), 2);
  assert.equal(stageScale(1366, 768), Math.min(1366 / 1920, 768 / 1080));
  assert.equal(stageScale(1920, 1080, 480), .75);
  assert.equal(stageScale(500, 300, 600), 0);
});

test("focus navigation follows visual geometry rather than DOM order", () => {
  const centers = [[200, 200], [100, 100], [200, 100], [100, 200]];
  assert.equal(pickClosestIndex(centers, 1, [1, 0]), 2);
  assert.equal(pickClosestIndex(centers, 1, [0, 1]), 3);
  assert.equal(pickClosestIndex(centers, 0, [-1, 0]), 3);
  assert.equal(pickClosestIndex(centers, 0, [0, -1]), 2);
  assert.equal(pickClosestIndex(centers, 0, [1, 0]), -1);
  assert.equal(pickClosestIndex(centers, -1, [1, 0]), 0);
  assert.equal(pickClosestIndex([], -1, [1, 0]), -1);
});

test("zero-sized and offscreen elements do not get a focus center", () => {
  assert.deepEqual(centerInViewport({left: 100, top: 100, width: 50, height: 50}, 1280, 720), [125, 125]);
  assert.equal(centerInViewport({left: 0, top: 0, width: 0, height: 50}, 1280, 720), null);
  assert.equal(centerInViewport({left: 1400, top: 100, width: 50, height: 50}, 1280, 720), null);
});

test("old keyboard events cannot crash room code input; invalid letters and remote arrows are ignored", () => {
  assert.equal(typedRoomCodeKey("a", 0), "A");
  assert.equal(typedRoomCodeKey(undefined, 65), "A");
  assert.equal(typedRoomCodeKey("Unidentified", 98), "2");
  assert.equal(typedRoomCodeKey("Backspace", 8), "Backspace");
  assert.equal(typedRoomCodeKey(undefined, 8), "Backspace");
  for (const invalid of ["O", "I", "0", "1", "ArrowLeft", "Enter", undefined]) {
    assert.equal(typedRoomCodeKey(invalid, 37), null);
  }
});

test("stage filters focus to the visible stage and does not synthesize Enter", () => {
  const stage = readFileSync(new URL("../../components/tv/stage.tsx", import.meta.url), "utf8");
  assert.match(stage, /stage\.querySelectorAll/);
  assert.match(stage, /document\.elementFromPoint/);
  assert.match(stage, /isContentEditable/);
  assert.match(stage, /aria-disabled/);
  assert.doesNotMatch(stage, /\.click\(/);
});
