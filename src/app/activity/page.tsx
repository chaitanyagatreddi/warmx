import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SignedOut } from "@/components/signed-out";
import { safeHttpUrl } from "@/lib/http";
import { getViewer } from "@/lib/viewer";
import { listComments, listPosts } from "@/lib/warmx";

async function Activity() {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const [posts, comments] = await Promise.all([listPosts(), listComments()]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[1.75rem] font-normal tracking-tight text-foreground">Stored activity</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          WarmX keeps Reddit IDs, permalinks, and timestamps. Removed or deleted items stay out of
          scope.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Posts</CardTitle>
          <CardDescription>
            {posts.length === 0
              ? "No posts are stored yet. Sync the first page from the overview or Composio screen."
              : `${posts.length} stored posts`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {posts.length === 0 ? (
            <p className="text-sm text-muted-foreground">The posts table is empty.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Subreddit</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Posted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.map((post) => {
                  const permalink = safeHttpUrl(post.permalink);
                  return (
                  <TableRow key={post.reddit_id}>
                    <TableCell>u/{post.username}</TableCell>
                    <TableCell className="font-mono text-xs">{post.reddit_id}</TableCell>
                    <TableCell>r/{post.subreddit}</TableCell>
                    <TableCell>
                      {permalink ? (
                        <a href={permalink} className="underline-offset-4 hover:underline">
                          {post.title}
                        </a>
                      ) : (
                        post.title
                      )}
                    </TableCell>
                    <TableCell>{post.posted_at}</TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comments</CardTitle>
          <CardDescription>
            {comments.length === 0
              ? "No comments are stored yet. Sync the first page from the overview or Composio screen."
              : `${comments.length} stored comments`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">The comments table is empty.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Subreddit</TableHead>
                  <TableHead>Parent post</TableHead>
                  <TableHead>Commented</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {comments.map((comment) => {
                  const permalink = safeHttpUrl(comment.permalink);
                  const label = comment.parent_title ?? comment.parent_post_id ?? "Parent post";
                  return (
                  <TableRow key={comment.reddit_id}>
                    <TableCell>u/{comment.username}</TableCell>
                    <TableCell className="font-mono text-xs">{comment.reddit_id}</TableCell>
                    <TableCell>r/{comment.subreddit}</TableCell>
                    <TableCell>
                      {permalink ? (
                        <a href={permalink} className="underline-offset-4 hover:underline">
                          {label}
                        </a>
                      ) : (
                        label
                      )}
                    </TableCell>
                    <TableCell>{comment.commented_at}</TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading stored activity…</p>}>
      <Activity />
    </Suspense>
  );
}
