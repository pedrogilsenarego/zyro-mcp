import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ToolDeps } from "../deps.js";
import { authedHandler, text, errorText } from "../toolkit.js";
import {
  FINANCE_EXPENSE_CATEGORIES,
  FINANCE_INCOME_CATEGORIES,
  FINANCE_TRANSACTION_KINDS,
} from "../../generated/contracts.js";
import { FinanceApi, type FinanceResult, type FinanceTransactionInput } from "./api.js";

const reply = (what: string, result: FinanceResult) =>
  result.ok
    ? text(`${what}: ${result.body}`)
    : errorText(`${what} failed (status ${result.status}): ${result.body}`);

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export function registerFinanceTools(server: McpServer, api: FinanceApi, deps: ToolDeps): void {
  server.tool(
    "list_finance_accounts",
    "List the user's contasStep (personal finance) accounts with their current balance. " +
      "Use the ids as accountId/toAccountId in record_finance_transaction.",
    {},
    { title: "List finance accounts", readOnlyHint: true, openWorldHint: false },
    authedHandler(deps, async (_args: Record<string, never>, { token }) => reply("Accounts", await api.listAccounts(token))),
  );

  server.tool(
    "list_finance_groups",
    "List the user's contasStep businesses (groups): personal, business, investment. " +
      "Use the ids as groupId in record_finance_transaction.",
    {},
    { title: "List finance businesses", readOnlyHint: true, openWorldHint: false },
    authedHandler(deps, async (_args: Record<string, never>, { token }) => reply("Groups", await api.listGroups(token))),
  );

  server.tool(
    "list_finance_transactions",
    "List contasStep transactions, optionally between two days (inclusive). " +
      "Check here before recording to avoid duplicates.",
    { from: day.optional().describe("YYYY-MM-DD"), to: day.optional().describe("YYYY-MM-DD") },
    { title: "List finance transactions", readOnlyHint: true, openWorldHint: false },
    authedHandler(deps, async (range: { from?: string; to?: string }, { token }) =>
      reply("Transactions", await api.listTransactions(token, range)),
    ),
  );

  server.tool(
    "record_finance_transaction",
    "Record a contasStep transaction, or replace one when transactionId is given " +
      "(the whole transaction is sent, so pass every field when updating). " +
      `Expense categories: ${FINANCE_EXPENSE_CATEGORIES.join(", ")}. ` +
      `Income categories: ${FINANCE_INCOME_CATEGORIES.join(", ")}. ` +
      "A transfer needs accountId and a different toAccountId and takes no category.",
    {
      transactionId: z.string().optional().describe("Omit to create; set to replace that transaction."),
      kind: z.enum(FINANCE_TRANSACTION_KINDS),
      amount: z.number().positive().describe("EUR, always positive; kind decides the direction."),
      category: z.string().nullable().optional(),
      occurredOn: day.describe("YYYY-MM-DD"),
      accountId: z.string().nullable().optional().describe("From list_finance_accounts."),
      toAccountId: z.string().nullable().optional().describe("Transfers only."),
      groupId: z.string().nullable().optional().describe("Business, from list_finance_groups."),
      unitId: z
        .string()
        .nullable()
        .optional()
        .describe("House inside the business: one of the group's linkedPropertyIds."),
      note: z.string().nullable().optional(),
    },
    { title: "Record finance transaction", readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    authedHandler(
      deps,
      async ({ transactionId, ...input }: { transactionId?: string } & FinanceTransactionInput, { token }) =>
        reply(transactionId ? "Update" : "Create", await api.saveTransaction(input, token, transactionId)),
    ),
  );

  server.tool(
    "delete_finance_transaction",
    "Delete a contasStep transaction (not casaStep-linked payments).",
    { transactionId: z.string() },
    { title: "Delete finance transaction", readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    authedHandler(deps, async ({ transactionId }: { transactionId: string }, { token }) =>
      reply("Delete", await api.deleteTransaction(transactionId, token)),
    ),
  );
}
