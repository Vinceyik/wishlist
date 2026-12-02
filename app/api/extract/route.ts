import { NextResponse } from "next/server";
import { extractFromImages, extractFromUrl } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const key = req.headers.get("x-ai-key")?.trim() || process.env.OPENCODE_API_KEY || "";
  if (!key) return NextResponse.json({ error: "未設定 AI key" }, { status: 400 });

  try {
    const body = (await req.json()) as { url?: string; images?: string[] };
    if (body.url) {
      return NextResponse.json({ ok: true, draft: await extractFromUrl(key, body.url) });
    }
    if (body.images?.length) {
      return NextResponse.json({ ok: true, draft: await extractFromImages(key, body.images.slice(0, 4)) });
    }
    return NextResponse.json({ error: "需要一條 link 或一張相" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
