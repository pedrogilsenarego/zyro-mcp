import { test } from "node:test";
import assert from "node:assert/strict";
import { BackendClient } from "../../backend/client.js";
import { InsuranceApi } from "./api.js";

function capturingClient() {
  const calls: { path: string; opts: any }[] = [];
  const client = {
    request: async (path: string, opts: any = {}) => {
      calls.push({ path, opts });
      return { ok: true, status: 200, body: "{}" };
    },
  } as unknown as BackendClient;
  return { api: new InsuranceApi(client), calls };
}

test("save posts a new policy and puts an existing one", async () => {
  const { api, calls } = capturingClient();
  await api.save("p 1", { type: "multi_risk", premium: 123.18 }, "tok");
  await api.save("p1", { type: "multi_risk" }, "tok", "i1");
  assert.equal(calls[0].path, "/property/p%201/insurance");
  assert.equal(calls[0].opts.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].opts.body), { type: "multi_risk", premium: 123.18 });
  assert.equal(calls[1].path, "/property/p1/insurance/i1");
  assert.equal(calls[1].opts.method, "PUT");
});

test("list gets and remove deletes the policy", async () => {
  const { api, calls } = capturingClient();
  await api.list("p1", "tok");
  await api.remove("p1", "i1", "tok");
  assert.equal(calls[0].path, "/property/p1/insurance");
  assert.equal(calls[0].opts.method, undefined);
  assert.equal(calls[1].path, "/property/p1/insurance/i1");
  assert.equal(calls[1].opts.method, "DELETE");
});
