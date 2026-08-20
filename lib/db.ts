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

// Connect on the first query, not on import. Next touches every route file
// during the build, when the env vars aren't around yet.
function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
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
