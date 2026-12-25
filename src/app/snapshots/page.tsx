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
import { getViewer } from "@/lib/viewer";
import { listSnapshots } from "@/lib/warmx";

async function Snapshots() {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const snapshots = await listSnapshots();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[1.75rem] font-normal tracking-tight text-foreground">Daily snapshots</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Weekly change will be calculated later by diffing these daily snapshots.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Snapshot history</CardTitle>
          <CardDescription>
            {snapshots.length === 0
              ? "No daily snapshots yet. A snapshot is stored after a successful first-page sync."
              : `${snapshots.length} stored snapshots`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {snapshots.length === 0 ? (
            <p className="text-sm text-muted-foreground">The snapshot table is empty.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Karma</TableHead>
                  <TableHead>Posts</TableHead>
                  <TableHead>Comments</TableHead>
                  <TableHead>Score total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshots.map((snapshot) => (
                  <TableRow key={snapshot.id}>
                    <TableCell>u/{snapshot.username}</TableCell>
                    <TableCell>{snapshot.snapshot_date}</TableCell>
                    <TableCell>{snapshot.karma ?? "—"}</TableCell>
                    <TableCell>{snapshot.post_count}</TableCell>
                    <TableCell>{snapshot.comment_count}</TableCell>
                    <TableCell>{snapshot.score_total ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SnapshotsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading snapshots…</p>}>
      <Snapshots />
    </Suspense>
  );
}
