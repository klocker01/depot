import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { links } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  await links.remove(Number(id));
  return NextResponse.json({ ok: true });
}
