import test from "node:test";
import assert from "node:assert/strict";
import {normalizeReferralCode,selectReferralCode,referralCookieOptions,REFERRAL_MAX_AGE} from "../../lib/referral-capture.mjs";
test("normalizes valid code",()=>assert.equal(normalizeReferralCode("  abcdef123456  "),"ABCDEF123456"));
test("rejects malformed codes",()=>{for(const x of [null,123,"","abc","ABCDEF12345/","A".repeat(33)])assert.equal(normalizeReferralCode(x),null)});
test("preserves first valid candidate",()=>assert.equal(selectReferralCode("ABCDEF123456","ABCDEF123457"),"ABCDEF123456"));
test("invalid existing candidate does not block valid incoming",()=>assert.equal(selectReferralCode("bad","ABCDEF123457"),"ABCDEF123457"));
test("cookie defaults are restrictive",()=>assert.deepEqual(referralCookieOptions(),{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:2592000}));
test("expiry is thirty days",()=>assert.equal(REFERRAL_MAX_AGE,2592000));
