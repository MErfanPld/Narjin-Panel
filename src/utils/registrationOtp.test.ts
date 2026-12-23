import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeRegistrationOtp, otpSecondsRemaining } from "./registrationOtp";

test("registration OTP preserves leading zeroes and accepts Persian and Arabic digits", () => {
  assert.equal(normalizeRegistrationOtp("۰۱۲۳۴۵"), "012345");
  assert.equal(normalizeRegistrationOtp("٠١٢٣٤٥"), "012345");
  assert.equal(normalizeRegistrationOtp(" ۰ 1-٢ ۳ ۴ 5 "), "012345");
  assert.equal(normalizeRegistrationOtp("abc!۱۲۳۴۵۶۷"), "123456");
  assert.equal(normalizeRegistrationOtp("۰"), "0");
});

test("resend timer respects elapsed background time", () => {
  assert.equal(otpSecondsRemaining(61000, 1000), 60);
  assert.equal(otpSecondsRemaining(61000, 51500), 10);
  assert.equal(otpSecondsRemaining(61000, 65000), 0);
});
