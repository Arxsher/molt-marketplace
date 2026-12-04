import { NextRequest, NextResponse } from "next/server";
import { createSeries, getAllSeries } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const series = await getAllSeries();
  return NextResponse.json({ series });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { title, synopsis, poster, tags } = (body ?? {}) as Record<string, unknown>;

  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }
  if (poster !== undefined && typeof poster !== "string") {
    return NextResponse.json({ error: "Poster must be a URL string" }, { status: 400 });
  }

  const series = await createSeries({
    title,
    synopsis: typeof synopsis === "string" ? synopsis : "",
    poster: typeof poster === "string" ? poster : "",
    tags: Array.isArray(tags) ? tags.filter((t): t is string => typeof t === "string") : [],
  });
  return NextResponse.json({ series }, { status: 201 });
}
