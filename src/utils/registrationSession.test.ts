import { test } from "node:test";
import assert from "node:assert/strict";
import { saveRegistrationChallenge, restoreRegistrationChallenge, forgetRegistrationChallenge } from "./registrationSession";

test("registration challenge never writes the password or OTP to session storage", () => {
  const values = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: { setItem: (k: string, v: string) => values.set(k, v),
      getItem: (k: string) => values.get(k) ?? null,
      removeItem: (k: string) => values.delete(k) },
  });
  try {
    const now = Date.now();
    saveRegistrationChallenge({ first_name: "QA", last_name: "Test", phone_number: "09129999999", password: "test-password-only", otp:"123456" }, now);
    const raw = [...values.values()].join("");
    assert.ok(raw.includes("09129999999"));
    assert.ok(!raw.includes("test-password-only"));
    assert.ok(!raw.includes("123456"));
    assert.equal(restoreRegistrationChallenge(now)?.data.password, "test-password-only");
    assert.equal(restoreRegistrationChallenge(now + 301000), null);
  } finally {
    forgetRegistrationChallenge();
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});
