import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFeatureIndex,
  canUsePanel,
  gateDecision,
  hasFeatureKey,
  hasPermissionCode,
  isLockedKey,
  limitReached,
  lockedNotice,
} from "./entitlements";
import type { SubscriptionAccess } from "../types/subscription";

const base: SubscriptionAccess = {
  status: "paid",
  state: "active",
  role: "owner",
  can_use_panel: true,
  features: [
    { key: "Employees", title: "کارکنان", limit_key: "max_employees", limit: 3, used: 3 },
    { key: "services", title: "خدمات" },
  ],
  locked_features: [{ key: "packages", title: "بسته‌ها" }],
  permissions: ["employee_list", "service_list"],
  limits: {
    max_employees: { label: "حداکثر کارمند", feature: "employees", limit: 3, used: 3, remaining: 0 },
    max_monthly_appointments: { label: "نوبت", feature: "reservations", limit: null, used: 7, remaining: null },
  },
};

test("canUsePanel follows can_use_panel, then status", () => {
  assert.equal(canUsePanel(base), true);
  assert.equal(canUsePanel({ ...base, can_use_panel: false }), false);
  assert.equal(canUsePanel(null), false);
  assert.equal(canUsePanel({ status: "trial" } as SubscriptionAccess), true);
});

test("feature keys are case-insensitive and come only from the API", () => {
  const idx = buildFeatureIndex(base);
  assert.equal(hasFeatureKey(idx, true, "employees"), true);
  assert.equal(hasFeatureKey(idx, true, "EMPLOYEES"), true);
  assert.equal(hasFeatureKey(idx, true, "packages"), false);
  assert.equal(hasFeatureKey(idx, false, "employees"), false); // اشتراک منقضی → همه بسته
  assert.equal(isLockedKey(idx, "Packages"), true);
});

test("permissions are the server-computed effective ones", () => {
  const idx = buildFeatureIndex(base);
  assert.equal(hasPermissionCode(idx, true, "employee_list"), true);
  assert.equal(hasPermissionCode(idx, true, "packages_list"), false);
  assert.equal(hasPermissionCode(idx, false, "employee_list"), false);
});

test("limits: unlimited (null) never reached; reached when used >= limit", () => {
  const idx = buildFeatureIndex(base);
  assert.equal(limitReached(idx.limits.max_employees), true);
  assert.equal(limitReached(idx.limits.max_monthly_appointments), false);
  assert.equal(limitReached(undefined), false);
});

test("empty/absent access yields an empty index (no crash)", () => {
  const idx = buildFeatureIndex(undefined);
  assert.equal(idx.features.length, 0);
  assert.deepEqual(idx.limits, {});
});

test("locked notice: employee gets no upgrade CTA, owner does", () => {
  const owner = lockedNotice(base, "بسته‌ها");
  const emp = lockedNotice({ ...base, role: "employee" }, "بسته‌ها");
  assert.equal(owner.showUpgrade, true);
  assert.equal(emp.showUpgrade, false);
  assert.match(emp.description, /مدیر سالن/);
  const expired = lockedNotice({ ...base, status: "blocked", can_use_panel: false, state: "canceled" });
  assert.equal(expired.title, "اشتراک لغو شده است");
});

const gate = (over: Partial<Parameters<typeof gateDecision>[0]> = {}) =>
  gateDecision({
    isLoading: false, panelOk: true, status: "paid", key: "employees",
    isLocked: false, hasFeature: true, redirectOnLocked: false, role: "owner", ...over,
  });

test("route guard decisions", () => {
  assert.equal(gate({ isLoading: true }).kind, "loading");
  assert.equal(gate().kind, "allow");
  assert.equal(gate({ key: null, hasFeature: false }).kind, "allow"); // مسیر بدون فیچر
  assert.equal(gate({ panelOk: false }).kind, "expired");
  assert.equal(gate({ status: "blocked" }).kind, "expired");
  assert.equal(gate({ isLocked: true, hasFeature: false }).kind, "locked");
  assert.equal(gate({ hasFeature: false }).kind, "missing");
});

test("redirect to /plans only for owners; employees see a message instead", () => {
  assert.equal(gate({ isLocked: true, redirectOnLocked: true }).redirect, true);
  assert.equal(gate({ isLocked: true, redirectOnLocked: true, role: "employee" }).redirect, false);
  assert.equal(gate({ panelOk: false, redirectOnLocked: true, role: "employee" }).redirect, false);
  assert.equal(gate({ isLocked: true }).redirect, false);
});

test("a key no Feature defines is not locked by the plan; a locked key stays locked", () => {
  const idx = buildFeatureIndex(base);
  assert.equal(hasFeatureKey(idx, true, "some_unknown_key"), true);
  assert.equal(hasFeatureKey(idx, true, "packages"), false); // صراحتاً قفل
  assert.equal(hasFeatureKey(idx, false, "some_unknown_key"), false); // اشتراک منقضی
});
