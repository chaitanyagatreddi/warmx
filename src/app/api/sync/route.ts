import { refuseCrossSiteWrite } from "@/lib/http";
import { getComposioStatus } from "@/lib/composio";
import { syncFirstPage } from "@/lib/sync";

export async function POST(request: Request) {
  const refused = refuseCrossSiteWrite(request);
  if (refused) {
    return refused;
  }
  if (!getComposioStatus().apiKeyConfigured) {
    return Response.json(
      { error: "COMPOSIO_API_KEY is not set. Live fetch stays off until the key is available to the app." },
      { status: 503 },
    );
  }
  try {
    const result = await syncFirstPage();
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    return Response.json({ error: message }, { status: 502 });
  }
}
