const COMPOSIO_API_BASE = "https://backend.composio.dev/api/v3.1";
const REDDIT_TOOLKIT_VERSION = "20261214_00";
const TRACKED_USERNAME = "Careful-Assistant481";

export type ComposioStatus = {
  apiKeyConfigured: boolean;
  liveFetchEnabled: boolean;
  trackedUsername: string;
};

export type ConnectedRedditAccount = {
  id: string;
  userId: string | null;
  status: string;
  alias: string | null;
};

type ConnectedAccountsResponse = {
  items?: Array<{
    id?: string;
    user_id?: string | null;
    status?: string;
    alias?: string | null;
    toolkit?: { slug?: string };
  }>;
};

type ExecuteResponse = {
  data?: unknown;
  error?: string | null;
  successful?: boolean;
};

export function getComposioApiKey(): string {
  return process.env.COMPOSIO_API_KEY?.trim() ?? "";
}

export function getComposioStatus(): ComposioStatus {
  const apiKeyConfigured = getComposioApiKey() !== "";
  return {
    apiKeyConfigured,
    liveFetchEnabled: apiKeyConfigured,
    trackedUsername: TRACKED_USERNAME,
  };
}

async function composioFetch(path: string, init?: RequestInit): Promise<Response> {
  const apiKey = getComposioApiKey();
  if (!apiKey) {
    throw new Error("COMPOSIO_API_KEY is not set.");
  }
  return fetch(`${COMPOSIO_API_BASE}${path}`, {
    ...init,
    headers: {
      "x-api-key": apiKey,
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export async function listActiveRedditAccounts(): Promise<ConnectedRedditAccount[]> {
  const params = new URLSearchParams();
  params.append("toolkit_slugs", "reddit");
  params.append("statuses", "ACTIVE");
  params.set("account_type", "ALL");
  params.set("limit", "50");

  const response = await composioFetch(`/connected_accounts?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Composio connected-account lookup failed with HTTP ${response.status}.`);
  }
  const body = (await response.json()) as ConnectedAccountsResponse;
  return (body.items ?? [])
    .filter((item) => item.id && item.toolkit?.slug === "reddit" && item.status === "ACTIVE")
    .map((item) => ({
      id: item.id as string,
      userId: item.user_id?.trim() ? item.user_id.trim() : null,
      status: item.status ?? "ACTIVE",
      alias: item.alias ?? null,
    }));
}

export async function executeRedditTool(
  toolSlug: string,
  connectedAccount: ConnectedRedditAccount,
  args: Record<string, unknown>,
): Promise<unknown> {
  if (!connectedAccount.userId) {
    throw new Error(
      "Composio did not return the dashboard Reddit connection user ID. WarmX stopped instead of guessing.",
    );
  }
  const payload: Record<string, unknown> = {
    connected_account_id: connectedAccount.id,
    user_id: connectedAccount.userId,
    version: REDDIT_TOOLKIT_VERSION,
    arguments: args,
  };

  const response = await composioFetch(`/tools/execute/${toolSlug}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as ExecuteResponse & { error?: unknown };
  if (!response.ok) {
    throw new Error(`Composio tool ${toolSlug} failed with HTTP ${response.status}.`);
  }
  if (body.successful === false) {
    throw new Error(typeof body.error === "string" && body.error ? body.error : `Composio tool ${toolSlug} was not successful.`);
  }
  return body.data;
}
