import test from "node:test";
import assert from "node:assert/strict";
import { guestRoomsLeft, parseGuestRooms } from "../../lib/guest-plays.mjs";

const never = async () => { throw new Error("nie powinno pytać bazy"); };

test("cookie keeps only unique room codes", () => {
  assert.deepEqual(parseGuestRooms("ABCD.ABCD.<x>.EFGH23.toolongcode"), ["ABCD", "EFGH23"]);
  assert.deepEqual(parseGuestRooms(undefined), []);
});
test("three plays, then an account", async () => {
  assert.deepEqual(await guestRoomsLeft([], 3, never), []);
  assert.deepEqual(await guestRoomsLeft(["A111", "B222"], 3, never), ["A111", "B222"]);
  assert.equal(await guestRoomsLeft(["A111", "B222", "C333"], 3, async () => false), null);
});
test("a room that never started gives the play back", async () => {
  assert.deepEqual(await guestRoomsLeft(["A111", "B222", "C333"], 3, async (code) => code === "B222"), ["A111", "C333"]);
});
test("failed lookup does not give a play back and zero disables guests", async () => {
  assert.equal(await guestRoomsLeft(["A111", "B222", "C333"], 3, never), null);
  assert.equal(await guestRoomsLeft([], 0, never), null);
});
