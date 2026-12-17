import type { BackendClient } from "../../backend/client.js";
import type {
  InsuranceCoverage,
  InsurancePaidVia,
  InsurancePeriodicity,
  InsuranceType,
} from "../../generated/contracts.js";

export type InsurancePolicyInput = {
  type: InsuranceType;
  insurer?: string | null;
  policyNumber?: string | null;
  premium?: number | null;
  periodicity?: InsurancePeriodicity;
  renewalDate?: string | null;
  insuredCapital?: number | null;
  coverages?: InsuranceCoverage[];
  paidVia?: InsurancePaidVia;
  autoPay?: boolean;
  notes?: string | null;
};

export type InsuranceResult = { ok: boolean; status: number; body: string };

const policiesPath = (propertyId: string) =>
  `/property/${encodeURIComponent(propertyId)}/insurance`;

export class InsuranceApi {
  constructor(private readonly client: BackendClient) {}

  async list(propertyId: string, accessToken: string): Promise<InsuranceResult> {
    const res = await this.client.request(policiesPath(propertyId), { accessToken });
    return { ok: res.ok, status: res.status, body: res.body };
  }

  /** Creates when insuranceId is absent; otherwise replaces the whole policy. */
  async save(
    propertyId: string,
    policy: InsurancePolicyInput,
    accessToken: string,
    insuranceId?: string,
  ): Promise<InsuranceResult> {
    const path = insuranceId
      ? `${policiesPath(propertyId)}/${encodeURIComponent(insuranceId)}`
      : policiesPath(propertyId);
    const res = await this.client.request(path, {
      method: insuranceId ? "PUT" : "POST",
      accessToken,
      body: JSON.stringify(policy),
      headers: { "Content-Type": "application/json" },
    });
    return { ok: res.ok, status: res.status, body: res.body };
  }

  async remove(propertyId: string, insuranceId: string, accessToken: string): Promise<InsuranceResult> {
    const res = await this.client.request(
      `${policiesPath(propertyId)}/${encodeURIComponent(insuranceId)}`,
      { method: "DELETE", accessToken },
    );
    return { ok: res.ok, status: res.status, body: res.body };
  }
}
