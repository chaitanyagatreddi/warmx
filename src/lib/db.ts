import { getCloudflareContext } from "@opennextjs/cloudflare";
import pg from "pg";

// On Cloudflare the database is reached through Hyperdrive (binding HYPERDRIVE), as Cloudflare's docs recommend:
// a direct pg connection from Workers to Supabase gets closed ("Connection terminated unexpectedly").
// Hyperdrive handles TLS itself, so no ssl option there. `next dev` on the Mac uses DATABASE_URL directly.
async function connectionOptions(): Promise<pg.ClientConfig> {
  if (process.env.NODE_ENV !== "development") {
    const { env } = await getCloudflareContext({ async: true });
    const hyperdrive = (env as unknown as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE;
    if (hyperdrive?.connectionString) {
      return { connectionString: hyperdrive.connectionString };
    }
  }
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (url === "") {
    throw new Error("No database: set the HYPERDRIVE binding on Cloudflare or DATABASE_URL locally.");
  }
  return { connectionString: url, ssl: { rejectUnauthorized: false } };
}

// One short-lived connection per query; Workers do not allow reusing a connection across requests.
// ponytail: connect per query; batch into one client per request if a page ever runs many queries.
export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const client = new pg.Client(await connectionOptions());
  await client.connect();
  try {
    return (await client.query(text, params)).rows as T[];
  } finally {
    await client.end();
  }
}
