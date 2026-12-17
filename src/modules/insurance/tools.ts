import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ToolDeps } from "../deps.js";
import { authedHandler, text, errorText } from "../toolkit.js";
import {
  INSURANCE_COVERAGES,
  INSURANCE_PAID_VIA,
  INSURANCE_PERIODICITIES,
  INSURANCE_TYPES,
} from "../../generated/contracts.js";
import { InsuranceApi, type InsurancePolicyInput, type InsuranceResult } from "./api.js";

const reply = (what: string, result: InsuranceResult) =>
  result.ok
    ? text(`${what}: ${result.body}`)
    : errorText(`${what} failed (status ${result.status}): ${result.body}`);

const propertyId = z.string().describe("Property id (from list_properties).");

export function registerInsuranceTools(server: McpServer, api: InsuranceApi, deps: ToolDeps): void {
  server.tool(
    "list_property_insurance",
    "List a property's insurance policies (the Seguros tab): type, insurer, " +
      "policyNumber, premium per periodicity, renewalDate, insuredCapital, " +
      "coverages, paidVia and the linked recurring charge.",
    { propertyId },
    { title: "List property insurance", readOnlyHint: true, openWorldHint: false },
    authedHandler(deps, async ({ propertyId }: { propertyId: string }, { token }) =>
      reply("Policies", await api.list(propertyId, token)),
    ),
  );

  server.tool(
    "save_property_insurance",
    "Create a property insurance policy, or replace an existing one when " +
      "insuranceId is given (the whole policy is sent: omitted optional fields " +
      "are cleared, so pass every field when updating). paidVia decides where " +
      "the premium is counted: 'direct' creates a recurring charge, 'credit' " +
      "adds it to the mortgage instalment, 'condominium' is informational.",
    {
      propertyId,
      insuranceId: z.string().optional().describe("Omit to create; set to replace that policy."),
      type: z.enum(INSURANCE_TYPES),
      insurer: z.string().nullable().optional(),
      policyNumber: z.string().nullable().optional(),
      premium: z
        .number()
        .nonnegative()
        .nullable()
        .optional()
        .describe("Amount paid each periodicity, in EUR (e.g. the yearly total for 'annual')."),
      periodicity: z.enum(INSURANCE_PERIODICITIES).optional().describe("Defaults to 'annual'."),
      renewalDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable()
        .optional()
        .describe("Next renewal/due date, YYYY-MM-DD."),
      insuredCapital: z.number().nonnegative().nullable().optional().describe("EUR."),
      coverages: z.array(z.enum(INSURANCE_COVERAGES)).optional(),
      paidVia: z.enum(INSURANCE_PAID_VIA).optional().describe("Defaults to 'direct'."),
      autoPay: z.boolean().optional().describe("Direct debit; only meaningful when paidVia is 'direct'."),
      notes: z.string().nullable().optional(),
    },
    { title: "Save property insurance", readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    authedHandler(
      deps,
      async (
        { propertyId, insuranceId, ...policy }: { propertyId: string; insuranceId?: string } & InsurancePolicyInput,
        { token },
      ) => reply(insuranceId ? "Update" : "Create", await api.save(propertyId, policy, token, insuranceId)),
    ),
  );

  server.tool(
    "delete_property_insurance",
    "Delete a property insurance policy and stop its recurring charge.",
    { propertyId, insuranceId: z.string() },
    { title: "Delete property insurance", readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    authedHandler(
      deps,
      async ({ propertyId, insuranceId }: { propertyId: string; insuranceId: string }, { token }) =>
        reply("Delete", await api.remove(propertyId, insuranceId, token)),
    ),
  );
}
