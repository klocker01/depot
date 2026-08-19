import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { files } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  return NextResponse.json(await files.all());
}

// Called by the browser after the blob upload finishes, to record the metadata.
export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const size = Number(body?.size);
  const blobUrl = String(body?.url ?? "");

  if (!name || !blobUrl || !Number.isFinite(size)) {
    return NextResponse.json({ error: "Missing file details" }, { status: 400 });
  }

  return NextResponse.json(await files.add(name, size, blobUrl), { status: 201 });
}
