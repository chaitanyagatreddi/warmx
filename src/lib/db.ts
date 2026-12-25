import pg from "pg";

// One short-lived connection per query. Cloudflare Workers do not allow a connection opened in one
// request to be reused by the next, so no shared pool.
// ponytail: connect per query; batch into one client per request if a page ever runs many queries.
export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (url === "") {
    throw new Error("DATABASE_URL is not set.");
  }
  const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    return (await client.query(text, params)).rows as T[];
  } finally {
    await client.end();
  }
}
