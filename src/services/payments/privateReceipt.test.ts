import { test } from "node:test";
import assert from "node:assert/strict";

const store: Record<string, string> = {};
(globalThis as unknown as {localStorage: unknown}).localStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => { store[key] = value; },
  removeItem: (key: string) => { delete store[key]; },
};
(globalThis as unknown as {window: unknown}).window = { location: { pathname: "/", assign() {} } };

const { default: api } = await import("../../utils/api");
const { fetchManualReceipt } = await import("./privateReceipt");

test("private receipt uses fixed authenticated endpoint and blob response", async () => {
  store.accessToken = "test-token";
  const picture = new Blob(["png"], {type: "image/png"});
  const controller = new AbortController();
  api.defaults.adapter = async config => {
    assert.equal(config.url, "/payments/manual-payments/42/receipt/");
    assert.equal(config.responseType, "blob");
    assert.equal(config.signal, controller.signal);
    assert.equal(config.headers.Authorization, "Bearer test-token");
    return {data: picture, status: 200, statusText: "OK", headers: {}, config};
  };
  assert.equal(await fetchManualReceipt(42, controller.signal), picture);
});

test("private receipt rejects invalid IDs and non-image responses", async () => {
  api.defaults.adapter = async config => ({
    data: new Blob(["<script>"], {type: "text/html"}), status: 200,
    statusText: "OK", headers: {}, config,
  });
  await assert.rejects(() => fetchManualReceipt(-1));
  await assert.rejects(() => fetchManualReceipt(3), /Invalid receipt image/);
});
