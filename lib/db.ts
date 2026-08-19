import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) throw new Error("DATABASE_URL is not set");

export const sql = neon(url);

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

let ready: Promise<void> | null = null;

// Runs once per cold start. Cheaper than wiring up a migration tool for two tables.
export function init() {
  if (!ready) {
    ready = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS links (
          id SERIAL PRIMARY KEY,
          url TEXT NOT NULL,
          title TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS files (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          size BIGINT NOT NULL,
          blob_url TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
    })();
  }
  return ready;
}

export const links = {
  async all() {
    await init();
    return (await sql`SELECT * FROM links ORDER BY id DESC`) as LinkRow[];
  },
  async add(url: string, title: string, note: string) {
    await init();
    const rows = (await sql`
      INSERT INTO links (url, title, note) VALUES (${url}, ${title}, ${note})
      RETURNING *`) as LinkRow[];
    return rows[0];
  },
  async remove(id: number) {
    await init();
    await sql`DELETE FROM links WHERE id = ${id}`;
  },
};

export const files = {
  async all() {
    await init();
    const rows = (await sql`SELECT * FROM files ORDER BY id DESC`) as FileRow[];
    return rows.map((r) => ({ ...r, size: Number(r.size) }));
  },
  async get(id: number) {
    await init();
    const rows = (await sql`SELECT * FROM files WHERE id = ${id}`) as FileRow[];
    return rows[0];
  },
  async add(name: string, size: number, blobUrl: string) {
    await init();
    const rows = (await sql`
      INSERT INTO files (name, size, blob_url) VALUES (${name}, ${size}, ${blobUrl})
      RETURNING *`) as FileRow[];
    return { ...rows[0], size: Number(rows[0].size) };
  },
  async remove(id: number) {
    await init();
    await sql`DELETE FROM files WHERE id = ${id}`;
  },
};
