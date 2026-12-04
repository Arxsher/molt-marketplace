import { NextRequest, NextResponse } from "next/server";
import { addEpisode } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { title, videoUrl } = (body ?? {}) as Record<string, unknown>;

  if (typeof videoUrl !== "string" || !videoUrl.trim()) {
    return NextResponse.json({ error: "A video URL is required" }, { status: 400 });
  }
  let parsed: URL;
  try {
    parsed = new URL(videoUrl);
  } catch {
    return NextResponse.json({ error: "Video URL is not a valid URL" }, { status: 400 });
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    return NextResponse.json({ error: "Video URL must start with http(s)://" }, { status: 400 });
  }

  const episode = await addEpisode(params.id, {
    title: typeof title === "string" ? title : "",
    videoUrl,
  });
  if (!episode) {
    return NextResponse.json({ error: "Series not found" }, { status: 404 });
  }
  return NextResponse.json({ episode }, { status: 201 });
}
