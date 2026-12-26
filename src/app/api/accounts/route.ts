import { requireViewer, scopeOf } from "@/lib/access";
import { refuseCrossSiteWrite } from "@/lib/http";
import { addAccount, deleteAccount } from "@/lib/warmx";

export async function POST(request: Request) {
  const refused = refuseCrossSiteWrite(request);
  if (refused) {
    return refused;
  }
  const identity = await requireViewer(request);
  if (identity instanceof Response) {
    return identity;
  }
  if (scopeOf(identity) !== null) {
    return Response.json({ error: "Your login can only view reports." }, { status: 403 });
  }

  let profileUrl = "";
  try {
    const body = (await request.json()) as { url?: unknown; username?: unknown };
    if (typeof body.url === "string" && body.url.trim() !== "") {
      profileUrl = body.url;
    } else if (typeof body.username === "string") {
      profileUrl = body.username;
    }
  } catch {
    return Response.json({ error: "Paste a Reddit profile URL." }, { status: 400 });
  }

  try {
    const account = await addAccount(profileUrl);
    return Response.json({ account });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add the account.";
    const status = message.includes("already tracked") || message.includes("can track") ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request) {
  const refused = refuseCrossSiteWrite(request);
  if (refused) {
    return refused;
  }
  const identity = await requireViewer(request);
  if (identity instanceof Response) {
    return identity;
  }
  if (scopeOf(identity) !== null) {
    return Response.json({ error: "Your login can only view reports." }, { status: 403 });
  }
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!(await deleteAccount(id))) {
    return Response.json({ error: "That account is not tracked." }, { status: 404 });
  }
  return Response.json({ deleted: id });
}
