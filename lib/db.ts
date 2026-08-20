import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export type LinkRow = {
  id: number;
  url: string;
  title: string;
  note: string;
  created_at: string;
};

export type FileRow = {
  id: number;
  name: string;
  size: number;
  blob_url: string;
  created_at: string;
};

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

// Vercel's storage integrations prefix their variables (storage1345_DATABASE_URL
// and friends), so match on the suffix instead of an exact name. Pooled first,
// direct connection only as a fallback.
function connectionString() {
  const env = process.env;
  const names = Object.keys(env).filter((k) => env[k]);

  const pick = (test: (k: string) => boolean) => {
    const hit = names.find(test);
    return hit ? env[hit] : undefined;
  };

  return (
    env.DATABASE_URL ||
    env.POSTGRES_URL ||
    pick((k) => k.endsWith("_DATABASE_URL")) ||
    pick((k) => k.endsWith("_POSTGRES_URL")) ||
    pick((k) => k.endsWith("DATABASE_URL_UNPOOLED")) ||
    pick((k) => k.endsWith("POSTGRES_URL_NON_POOLING"))
  );
}

// Connect on the first query, not on import. Next touches every route file
// during the build, when the env vars aren't around yet.
function sql() {
  if (!client) {
    const url = connectionString();
    if (!url) throw new Error("No Postgres connection string in the environment");
    client = neon(url);
  }
  return client;
}

// Two tables, so no migration tool. Runs once per cold start.
function init() {
  if (!ready) {
    const db = sql();
    ready = (async () => {
      await db`
        CREATE TABLE IF NOT EXISTS links (
          id SERIAL PRIMARY KEY,
          url TEXT NOT NULL,
          title TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await db`
        CREATE TABLE IF NOT EXISTS files (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          size BIGINT NOT NULL,
          blob_url TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

export const links = {
  async all() {
    await init();
    return (await sql()`SELECT * FROM links ORDER BY id DESC`) as LinkRow[];
  },
  async add(url: string, title: string, note: string) {
    await init();
    const rows = (await sql()`
      INSERT INTO links (url, title, note) VALUES (${url}, ${title}, ${note})
      RETURNING *`) as LinkRow[];
    return rows[0];
  },
  async remove(id: number) {
    await init();
    await sql()`DELETE FROM links WHERE id = ${id}`;
  },
};

export const files = {
  async all() {
    await init();
    const rows = (await sql()`SELECT * FROM files ORDER BY id DESC`) as FileRow[];
    return rows.map((r) => ({ ...r, size: Number(r.size) }));
  },
  async get(id: number) {
    await init();
    const rows = (await sql()`SELECT * FROM files WHERE id = ${id}`) as FileRow[];
    return rows[0];
  },
  async add(name: string, size: number, blobUrl: string) {
    await init();
    const rows = (await sql()`
      INSERT INTO files (name, size, blob_url) VALUES (${name}, ${size}, ${blobUrl})
      RETURNING *`) as FileRow[];
    return { ...rows[0], size: Number(rows[0].size) };
  },
  async remove(id: number) {
    await init();
    await sql()`DELETE FROM files WHERE id = ${id}`;
  },
};
