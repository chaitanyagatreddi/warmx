import { requireIdentity } from "../../../../cursor/identity";
import { refuseCrossSiteWrite } from "@/lib/http";
import { composioKeyBlockMessage, getComposioStatus } from "@/lib/composio";
import { syncFirstPage } from "@/lib/sync";

export async function POST(request: Request) {
  const refused = refuseCrossSiteWrite(request);
  if (refused) {
    return refused;
  }
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }
  const composio = getComposioStatus();
  if (!composio.apiKeyConfigured) {
    return Response.json(
      { error: "COMPOSIO_API_KEY is saved as an App Secret, but this preview cannot receive it. Live fetch stays off here." },
      { status: 503 },
    );
  }
  if (!composio.liveFetchEnabled) {
    return Response.json(
      {
        error:
          composioKeyBlockMessage(composio.keyKind) ??
          "COMPOSIO_API_KEY cannot be used for live Reddit fetch.",
      },
      { status: 503 },
    );
  }
  let accountId = "";
  try {
    const body = (await request.json()) as { accountId?: unknown };
    accountId = typeof body.accountId === "string" ? body.accountId.trim() : "";
  } catch {
    return Response.json({ error: "Choose which tracked account to sync." }, { status: 400 });
  }
  if (!accountId) {
    return Response.json({ error: "Choose which tracked account to sync." }, { status: 400 });
  }
  try {
    const result = await syncFirstPage(accountId);
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    return Response.json({ error: message }, { status: 502 });
  }
}
