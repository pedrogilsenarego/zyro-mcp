import { test } from "node:test";
import assert from "node:assert/strict";
import { BackendClient } from "../../backend/client.js";
import { FinanceApi } from "./api.js";

function capturingClient() {
  const calls: { path: string; opts: any }[] = [];
  const client = {
    request: async (path: string, opts: any = {}) => {
      calls.push({ path, opts });
      return { ok: true, status: 200, body: "{}" };
    },
  } as unknown as BackendClient;
  return { api: new FinanceApi(client), calls };
}

test("saveTransaction posts a new one and puts an existing one", async () => {
  const { api, calls } = capturingClient();
  const tx = { kind: "expense" as const, amount: 18.98, category: "transport", occurredOn: "2026-12-17" };
  await api.saveTransaction(tx, "tok");
  await api.saveTransaction(tx, "tok", "t 1");
  assert.equal(calls[0].path, "/finance/transactions");
  assert.equal(calls[0].opts.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].opts.body), tx);
  assert.equal(calls[1].path, "/finance/transactions/t%201");
  assert.equal(calls[1].opts.method, "PUT");
});

test("listTransactions only sends the range it was given", async () => {
  const { api, calls } = capturingClient();
  await api.listTransactions("tok");
  await api.listTransactions("tok", { from: "2026-12-01" });
  assert.equal(calls[0].path, "/finance/transactions");
  assert.equal(calls[0].opts.body, undefined);
  assert.equal(calls[1].path, "/finance/transactions?from=2026-12-01");
});

test("reads and delete hit the finance routes", async () => {
  const { api, calls } = capturingClient();
  await api.listAccounts("tok");
  await api.listGroups("tok");
  await api.deleteTransaction("t1", "tok");
  assert.deepEqual(
    calls.map((c) => [c.path, c.opts.method]),
    [
      ["/finance/accounts", undefined],
      ["/finance/groups", undefined],
      ["/finance/transactions/t1", "DELETE"],
    ],
  );
});
