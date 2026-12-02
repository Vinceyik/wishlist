import { readFileSync } from "node:fs";
import path from "node:path";

const REPO = process.env.GITHUB_REPO || "Vinceyik/wishlist";
const BRANCH = process.env.GITHUB_BRANCH || "main";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-z0-9-]+\.jpg$/i.test(file)) return new Response("bad name", { status: 400 });

  if (process.env.NODE_ENV !== "production" || process.env.USE_LOCAL_DATA) {
    try {
      const buf = readFileSync(path.join(process.cwd(), "data", "photos", file));
      return new Response(buf, {
        headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" },
      });
    } catch {
      /* fall through */
    }
  }

  return Response.redirect(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/data/photos/${file}`, 307);
}
