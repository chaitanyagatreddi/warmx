const COMPOSIO_API_BASE = "https://backend.composio.dev/api/v3.1";
const REDDIT_TOOLKIT_VERSION = "20261214_00";
const TRACKED_USERNAME = "Careful-Assistant481";

export type ComposioKeyKind = "missing" | "project" | "user" | "organization" | "connect" | "unrecognized";

export type ComposioStatus = {
  apiKeyConfigured: boolean;
  liveFetchEnabled: boolean;
  trackedUsername: string;
  keyKind: ComposioKeyKind;
  keyLength: number;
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
  let value = process.env.COMPOSIO_API_KEY ?? "";
  value = value.replace(/^\uFEFF/, "").trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  value = value.replace(/^Bearer\s+/i, "");
  value = value.replace(/^COMPOSIO_API_KEY\s*=\s*/i, "");
  value = value.replace(/^x-api-key\s*:\s*/i, "");
  value = value.replace(/^x-user-api-key\s*:\s*/i, "");
  return value.replace(/\s+/g, "");
}

export function getComposioKeyKind(apiKey = getComposioApiKey()): ComposioKeyKind {
  if (!apiKey) {
    return "missing";
  }
  if (apiKey.startsWith("uak_")) {
    return "user";
  }
  if (apiKey.startsWith("oak_")) {
    return "organization";
  }
  if (apiKey.startsWith("ck_")) {
    return "connect";
  }
  if (apiKey.startsWith("ak_")) {
    return "project";
  }
  return "unrecognized";
}

export function composioKeyBlocksFetch(kind: ComposioKeyKind): boolean {
  return kind === "organization" || kind === "connect";
}

export function composioKeyBlockMessage(kind: ComposioKeyKind): string | null {
  if (kind === "organization") {
    return "COMPOSIO_API_KEY is an organization API key. WarmX needs the Platform project API key that starts with ak_, from dashboard.composio.dev → Platform → API Keys.";
  }
  if (kind === "connect") {
    return "COMPOSIO_API_KEY is a Composio Connect key that starts with ck_. That key is for MCP clients. WarmX needs the Platform project API key that starts with ak_, from dashboard.composio.dev → Platform → API Keys.";
  }
  return null;
}

export function describeComposioKey(status: ComposioStatus): string {
  if (status.keyKind === "missing") {
    return "COMPOSIO_API_KEY is saved as an App Secret, but this preview cannot receive it.";
  }
  if (status.keyKind === "project") {
    return `Saved value looks like a project API key (${status.keyLength} characters).`;
  }
  if (status.keyKind === "user") {
    return `Saved value looks like a user API key (${status.keyLength} characters). WarmX sends it as x-user-api-key.`;
  }
  if (status.keyKind === "organization") {
    return `Saved value looks like an organization API key (${status.keyLength} characters). WarmX needs the Platform project API key that starts with ak_.`;
  }
  if (status.keyKind === "connect") {
    return `Saved value is a Composio Connect key that starts with ck_ (${status.keyLength} characters). That key is for MCP clients. WarmX needs the Platform project API key that starts with ak_, from dashboard.composio.dev → Platform → API Keys.`;
  }
  return `Saved value does not look like a Composio project, user, or organization API key (${status.keyLength} characters).`;
}

function composioAuthHeaders(apiKey: string): Record<string, string> {
  if (apiKey.startsWith("uak_")) {
    return { "x-user-api-key": apiKey };
  }
  return { "x-api-key": apiKey };
}

async function composioErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: { message?: string; suggested_fix?: string } | string;
      message?: string;
    };
    const message =
      typeof body.error === "string"
        ? body.error
        : body.error?.message ?? body.message ?? "";
    const fix = typeof body.error === "object" ? body.error?.suggested_fix : "";
    const detail = [message, fix].filter(Boolean).join(" ");
    return detail ? `${fallback} ${detail}` : fallback;
  } catch {
    return fallback;
  }
}

export function getComposioStatus(): ComposioStatus {
  const apiKey = getComposioApiKey();
  const keyKind = getComposioKeyKind(apiKey);
  const apiKeyConfigured = apiKey !== "";
  return {
    apiKeyConfigured,
    liveFetchEnabled: apiKeyConfigured && !composioKeyBlocksFetch(keyKind),
    trackedUsername: TRACKED_USERNAME,
    keyKind,
    keyLength: apiKey.length,
  };
}

export async function describeComposioConnection(): Promise<string> {
  const status = getComposioStatus();
  if (!status.apiKeyConfigured) {
    return "COMPOSIO_API_KEY is saved as an App Secret, but this preview cannot receive it, so WarmX cannot list Reddit connections here.";
  }
  if (composioKeyBlocksFetch(status.keyKind)) {
    return describeComposioKey(status);
  }
  try {
    const accounts = await listActiveRedditAccounts();
    if (accounts.length === 0) {
      return `${describeComposioKey(status)} No active Reddit connection was found in Composio.`;
    }
    if (accounts.length > 1) {
      return `${describeComposioKey(status)} More than one active Reddit connection was found. WarmX will not guess which one to use.`;
    }
    if (!accounts[0].userId) {
      return `${describeComposioKey(status)} One active Reddit connection was found, but Composio did not return its user ID. WarmX will not guess that ID.`;
    }
    return `${describeComposioKey(status)} One active Reddit connection was found (${accounts[0].id}).`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not list Composio Reddit connections.";
    return `${describeComposioKey(status)} ${message}`;
  }
}

async function composioFetch(path: string, init?: RequestInit): Promise<Response> {
  const apiKey = getComposioApiKey();
  if (!apiKey) {
    throw new Error("COMPOSIO_API_KEY is not set.");
  }
  const blocked = composioKeyBlockMessage(getComposioKeyKind(apiKey));
  if (blocked) {
    throw new Error(blocked);
  }
  return fetch(`${COMPOSIO_API_BASE}${path}`, {
    ...init,
    headers: {
      ...composioAuthHeaders(apiKey),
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
    throw new Error(
      await composioErrorMessage(
        response,
        `Composio connected-account lookup failed with HTTP ${response.status}.`,
      ),
    );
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

/** Reddit answered 429. The limit belongs to Composio's shared Reddit app, so other people's calls use it up too. */
export class RedditBusyError extends Error {
  retryAfter: number;
  constructor(retryAfter: number) {
    super("Reddit is busy right now.");
    this.name = "RedditBusyError";
    this.retryAfter = retryAfter;
  }
}

// ponytail: Reddit's window was seen refilling on every 10-minute clock mark, and the tool reply carries no
// reset time. If Reddit moves the mark, a retry lands early and simply waits for the next one.
export function secondsUntilRedditRefill(now = Date.now()): number {
  return 600 - (Math.floor(now / 1000) % 600) + 3;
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
  if (!response.ok) {
    throw new Error(
      await composioErrorMessage(response, `Composio tool ${toolSlug} failed with HTTP ${response.status}.`),
    );
  }
  const body = (await response.json()) as ExecuteResponse & { error?: unknown };
  if (body.successful === false) {
    const detail = (body.data ?? {}) as { status_code?: number; http_error?: string };
    if (detail.status_code === 429) {
      throw new RedditBusyError(secondsUntilRedditRefill());
    }
    const reason = (typeof body.error === "string" && body.error) || detail.http_error;
    throw new Error(reason || `Composio tool ${toolSlug} was not successful.`);
  }
  return body.data;
}
