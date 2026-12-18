import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BackendClient } from "./backend/client.js";
import type { ToolDeps } from "./modules/deps.js";
import { ListingsApi } from "./modules/listings/api.js";
import { registerListingTools } from "./modules/listings/tools.js";
import { GuestsApi } from "./modules/guests/api.js";
import { registerGuestTools } from "./modules/guests/tools.js";
import { NotificationsApi } from "./modules/notifications/api.js";
import { registerNotificationTools } from "./modules/notifications/tools.js";
import { PropertiesApi } from "./modules/properties/api.js";
import { registerPropertyTools } from "./modules/properties/tools.js";
import { PaymentsApi } from "./modules/payments/api.js";
import { registerPaymentTools } from "./modules/payments/tools.js";
import { ChargesApi, ChargesWriteApi } from "./modules/charges/api.js";
import { registerChargeTools } from "./modules/charges/tools.js";
import { InsuranceApi } from "./modules/insurance/api.js";
import { registerInsuranceTools } from "./modules/insurance/tools.js";
import { FinanceApi } from "./modules/finance/api.js";
import { registerFinanceTools } from "./modules/finance/tools.js";
import { EventsApi } from "./modules/events/api.js";
import { registerEventTools } from "./modules/events/tools.js";
import { UsersApi } from "./modules/users/api.js";
import { registerUserTools } from "./modules/users/tools.js";
import { AdminApi } from "./modules/admin/api.js";
import { registerAdminTools } from "./modules/admin/tools.js";
import { SearchApi } from "./modules/search/api.js";
import { registerSearchTools } from "./modules/search/tools.js";
import { resolveRole, isAdminRole } from "./modules/identity.js";

/**
 * Composition root: builds an MCP server for a single request and registers
 * each domain module's tools. `deps` carries the caller's identity, resolved
 * from the validated OAuth token — never from tool arguments.
 */
export async function createMcpServer(
  client: BackendClient,
  deps: ToolDeps,
): Promise<McpServer> {
  const server = new McpServer(
    { name: "zyro-mcp", version: "0.0.1" },
    {
      instructions: [
        "You act inside a user's Zyr-o / imocerto account, scoped by their auth",
        "token. Never ask for or accept a user id — identity always comes from",
        "the token.",
        "",
        "Business rules are enforced by the backend, not here — when a call",
        "fails, relay the backend's error verbatim rather than guessing.",
        "",
        "A user sees both their own resources and ones shared with them, but can",
        "only modify what they own or were granted edit access to. A permission",
        "error on a write means they have view-only access — tell them that.",
        "",
        "The only exception to identity-from-token are the admin-only tools",
        "(named admin_*), which take an explicit target user id — use them just",
        "to act on another user's behalf when an admin asks, never otherwise.",
      ].join("\n"),
    },
  );

  const listingsApi = new ListingsApi(client);
  registerListingTools(server, listingsApi, deps);
  registerGuestTools(server, new GuestsApi(client), deps);
  registerNotificationTools(server, new NotificationsApi(client), deps);
  registerPropertyTools(server, new PropertiesApi(client), listingsApi, deps);
  registerPaymentTools(server, new PaymentsApi(client), deps);
  registerChargeTools(server, new ChargesApi(client), new ChargesWriteApi(client), deps);
  registerInsuranceTools(server, new InsuranceApi(client), deps);
  registerFinanceTools(server, new FinanceApi(client), deps);
  registerEventTools(server, new EventsApi(client), deps);
  registerUserTools(server, new UsersApi(client), deps);
  registerSearchTools(server, new SearchApi(client), deps);

  // Admin-only tools are registered conditionally so non-admins never see them
  // in the tool list. Role comes from /me (cached); the backend still enforces
  // admin on every admin endpoint, so this is a UX gate, not the security one.
  const role = await resolveRole(client, deps.getAccessToken(), deps.getUserId());
  if (isAdminRole(role)) {
    registerAdminTools(server, new AdminApi(client), listingsApi, deps);
  }

  return server;
}
