import { test } from "node:test";
import assert from "node:assert/strict";

// api.ts به localStorage/window دسترسی دارد (فقط در مسیرهای خطا)؛ برای Node مقدار ساختگی می‌گذاریم.
const store: Record<string, string> = {};
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as unknown as { window: unknown }).window = { location: { pathname: "/", assign() {} } };

type Cfg = { url?: string; params?: { page?: number } };
const { default: api } = await import("./api");
const { getAllPages } = await import("./pagination");
const { getSubscriptionAccess } = await import("../services/landing/subscription");
const { parseApiError } = await import("./parseApiError");
const { buildFeatureIndex, hasPermissionCode } = await import("./entitlements");

const reply = (config: Cfg, status: number, data: unknown) => {
  if (status >= 400) {
    const err = Object.assign(new Error(`status ${status}`), {
      isAxiosError: true, config, response: { status, data, headers: {} },
    });
    return Promise.reject(err);
  }
  return Promise.resolve({ data, status, statusText: "OK", headers: {}, config });
};

test("access endpoint: employee receives effective permissions and role", async () => {
  api.defaults.adapter = async (c) => reply(c as Cfg, 200, {
    status: "paid", state: "active", role: "employee", can_use_panel: true,
    features: [{ key: "employees", title: "کارکنان" }], locked_features: [],
    permissions: ["employee_list"], limits: {},
  });
  const access = await getSubscriptionAccess();
  assert.equal(access?.role, "employee");
  const idx = buildFeatureIndex(access);
  assert.equal(hasPermissionCode(idx, true, "employee_list"), true);
  assert.equal(hasPermissionCode(idx, true, "packages_list"), false);
});

test("access endpoint: 404 (customer without business) is treated as no subscription, not an error", async () => {
  api.defaults.adapter = async (c) => reply(c as Cfg, 404, { detail: "nf" });
  assert.equal(await getSubscriptionAccess(), null);
});

test("access endpoint: other errors propagate (no silent swallow)", async () => {
  api.defaults.adapter = async (c) => reply(c as Cfg, 500, { detail: "boom" });
  await assert.rejects(() => getSubscriptionAccess());
});

test("paginated lists are fully fetched; plain arrays still work", async () => {
  const all = Array.from({ length: 230 }, (_, i) => ({ id: i + 1 }));
  api.defaults.adapter = async (c) => {
    const p = (c as Cfg).params?.page ?? 1;
    return reply(c as Cfg, 200, { count: 230, next: p < 3 ? "x" : null, previous: null, results: all.slice((p - 1) * 100, p * 100) });
  };
  assert.equal((await getAllPages("/x/")).length, 230);
  api.defaults.adapter = async (c) => reply(c as Cfg, 200, [{ id: 1 }]);
  assert.equal((await getAllPages("/x/")).length, 1);
});

test("structured 403 errors from the backend are shown to the user", () => {
  const err = (data: unknown) => ({ isAxiosError: true, response: { status: 403, data, headers: {} } });
  assert.match(
    parseApiError(err({ detail: "سقف پلن شما برای «حداکثر تعداد کارمند» پر شده است (1 از 1).", code: "feature_limit_exceeded", limit: 1, used: 1 })),
    /سقف پلن/,
  );
  assert.match(parseApiError(err({ detail: "اشتراک شما منقضی شده است.", code: "subscription_required" })), /اشتراک فعال/);
  assert.equal(parseApiError(err({ detail: "دسترسی ندارید." })), "دسترسی ندارید.");
});

test("banner errors show the server validation message without rendering a raw HTML error page", () => {
  const err = (data: unknown) => ({ isAxiosError: true, response: { status: 400, data, headers: {} } });
  assert.equal(parseApiError(err({ image: ["فرمت تصویر معتبر نیست."] })), "فرمت تصویر معتبر نیست.");
  assert.match(parseApiError(err("<!doctype html><html><h1>Bad Request (400)</h1></html>")), /اطلاعات ارسالی/);
});
