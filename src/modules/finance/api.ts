import type { BackendClient } from "../../backend/client.js";
import type { FinanceTransactionKind } from "../../generated/contracts.js";

export type FinanceTransactionInput = {
  kind: FinanceTransactionKind;
  amount: number;
  category?: string | null;
  occurredOn: string;
  accountId?: string | null;
  toAccountId?: string | null;
  groupId?: string | null;
  unitId?: string | null;
  note?: string | null;
};

export type FinanceResult = { ok: boolean; status: number; body: string };

const json = { "Content-Type": "application/json" };

export class FinanceApi {
  constructor(private readonly client: BackendClient) {}

  private async call(path: string, accessToken: string, init: { method?: string; body?: unknown } = {}) {
    const res = await this.client.request(path, {
      accessToken,
      method: init.method,
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body), headers: json }),
    });
    return { ok: res.ok, status: res.status, body: res.body };
  }

  listAccounts(accessToken: string): Promise<FinanceResult> {
    return this.call("/finance/accounts", accessToken);
  }

  listGroups(accessToken: string): Promise<FinanceResult> {
    return this.call("/finance/groups", accessToken);
  }

  listTransactions(accessToken: string, range: { from?: string; to?: string } = {}): Promise<FinanceResult> {
    const query = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]);
    return this.call(`/finance/transactions${query.size ? `?${query}` : ""}`, accessToken);
  }

  /** Creates when transactionId is absent; otherwise replaces the whole transaction. */
  saveTransaction(input: FinanceTransactionInput, accessToken: string, transactionId?: string): Promise<FinanceResult> {
    return transactionId
      ? this.call(`/finance/transactions/${encodeURIComponent(transactionId)}`, accessToken, { method: "PUT", body: input })
      : this.call("/finance/transactions", accessToken, { method: "POST", body: input });
  }

  deleteTransaction(transactionId: string, accessToken: string): Promise<FinanceResult> {
    return this.call(`/finance/transactions/${encodeURIComponent(transactionId)}`, accessToken, { method: "DELETE" });
  }
}
