import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkNewPassword, newPasswordError, readRecoveryLink, resetRequestError } from "../../lib/password-reset.ts";

test("link z e-maila: kod, gotowa sesja, błąd i zwykłe wejście", () => {
  assert.equal(readRecoveryLink("?token_hash=abc&type=recovery", "").token, "abc");
  assert.equal(readRecoveryLink("?token_hash=abc&type=email", "").token, null);
  assert.equal(readRecoveryLink("", "#access_token=x&type=recovery").session, true);
  assert.equal(readRecoveryLink("", "#access_token=x&type=signup").session, false);
  assert.equal(readRecoveryLink("", "#error=access_denied&error_code=otp_expired").failed, true);
  assert.deepEqual(readRecoveryLink("", ""), { token: null, session: false, failed: false });
});

test("hasło i komunikaty", () => {
  assert.match(checkNewPassword("krotkie", "krotkie"), /8 znaków/);
  assert.match(checkNewPassword("dlugiehaslo", "innehaslo1"), /takie same/);
  assert.equal(checkNewPassword("dlugiehaslo", "dlugiehaslo"), "");
  assert.match(resetRequestError({ status: 429 }), /Odczekaj/);
  assert.match(newPasswordError({ code: "same_password" }), /takie samo/);
});

test("szablon e-maila prowadzi do strony nowego hasła", async () => {
  const html = await readFile(new URL("../../docs/email/nowe-haslo.html", import.meta.url), "utf8");
  assert.ok(html.includes("https://www.zagraj.fun/nowe-haslo?token_hash={{ .TokenHash }}&amp;type=recovery"));
});
