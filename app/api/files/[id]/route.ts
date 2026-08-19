import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { auth } from "@/auth";
import { files } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const row = await files.get(Number(id));
  if (row) {
    await del(row.blob_url).catch(() => {});
    await files.remove(row.id);
  }
  return NextResponse.json({ ok: true });
}
