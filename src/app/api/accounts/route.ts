import { requireViewer } from "@/lib/access";
import { getComposioStatus, RedditBusyError } from "@/lib/composio";
import { refuseCrossSiteWrite } from "@/lib/http";
import { syncFirstPage } from "@/lib/sync";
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
    if (!getComposioStatus().liveFetchEnabled) {
      return Response.json({ account, synced: false });
    }
    try {
      const sync = await syncFirstPage(account.id);
      return Response.json({
        account,
        synced: true,
        postsStored: sync.postsStored,
        commentsStored: sync.commentsStored,
      });
    } catch (error) {
      const syncError =
        error instanceof RedditBusyError
          ? "Reddit is busy right now. Click Sync on this account and WarmX will keep trying."
          : error instanceof Error
            ? error.message
            : "Sync failed.";
      return Response.json({ account, synced: false, syncError });
    }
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
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!(await deleteAccount(id))) {
    return Response.json({ error: "That account is not tracked." }, { status: 404 });
  }
  return Response.json({ deleted: id });
}
