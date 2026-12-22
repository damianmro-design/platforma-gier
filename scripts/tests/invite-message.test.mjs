import assert from "node:assert/strict";
import test from "node:test";
import { inviteText, whatsAppUrl } from "../../lib/invite-message.mjs";

const url = "https://www.zagraj.fun/inspiracje/artykul/przyklad";

test("zaproszenie działa bez terminu i miejsca", () => {
  assert.equal(inviteText("  ", ""), "Wpadasz? Gramy! Tu są pomysły na wieczór:");
});

test("zaproszenie zawiera podany termin i miejsce", () => {
  assert.equal(inviteText("Sobota, 20:00", "u Kuby"), "Wpadasz? Gramy! Sobota, 20:00, u Kuby. Tu są pomysły na wieczór:");
});

test("link do WhatsAppa koduje znaki specjalne i zachowuje czysty adres", () => {
  const link = new URL(whatsAppUrl("piątek & sobota", "u Żanety #3", url));
  assert.equal(link.origin, "https://wa.me");
  assert.equal(link.searchParams.get("text"), `Wpadasz? Gramy! piątek & sobota, u Żanety #3. Tu są pomysły na wieczór: ${url}`);
  assert.equal([...link.searchParams.keys()].length, 1);
});
