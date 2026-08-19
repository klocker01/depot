import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { links } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  return NextResponse.json(await links.all());
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const body = await req.json().catch(() => null);
  let url = (body?.url ?? "").trim();
  const title = (body?.title ?? "").trim();
  const note = (body?.note ?? "").trim();

  if (!url) return NextResponse.json({ error: "A URL is required" }, { status: 400 });
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;

  try {
    new URL(url);
  } catch {
    return NextResponse.json({ error: "That doesn't look like a valid URL" }, { status: 400 });
  }

  return NextResponse.json(await links.add(url, title, note), { status: 201 });
}
