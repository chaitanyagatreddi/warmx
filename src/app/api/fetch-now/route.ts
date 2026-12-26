import { requireViewer, scopeOf } from "@/lib/access";
import { refuseCrossSiteWrite } from "@/lib/http";

// Starts the "WarmX fetch now" Make scenario by calling its webhook. The webhook link is a secret (MAKE_WEBHOOK_URL).
export async function POST(request: Request) {
  const refused = refuseCrossSiteWrite(request);
  if (refused) return refused;
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  if (scopeOf(identity) !== null) return Response.json({ error: "Your login can only view reports." }, { status: 403 });
  const hook = process.env.MAKE_WEBHOOK_URL;
  if (!hook) return Response.json({ error: "Fetch now is not set up yet." }, { status: 503 });
  const res = await fetch(hook, { method: "POST" }).catch(() => null);
  if (!res?.ok) return Response.json({ error: "Make did not accept the request. Try Run once in Make." }, { status: 502 });
  return Response.json({ started: true });
}
