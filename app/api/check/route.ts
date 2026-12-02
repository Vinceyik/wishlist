import { NextResponse } from "next/server";
import { getItems, putItems } from "@/lib/github";
import { fetchQuote } from "@/lib/price";
import { fitOf } from "@/lib/fit";
import type { Item } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const gh = req.headers.get("x-gh-token");
  if (!gh) return NextResponse.json({ error: "未設定 GitHub token" }, { status: 401 });

  try {
    const body = (await req.json().catch(() => ({}))) as { id?: string };
    const items = await getItems();
    const targets = body.id ? items.filter((i) => i.id === body.id) : items;
    if (targets.length === 0) return NextResponse.json({ error: "找不到" }, { status: 404 });

    const results: Array<{ id: string; ok: boolean; amount?: number; changed?: boolean; error?: string }> = [];

    for (const item of targets) {
      if (item.price.source.kind === "manual") {
        results.push({ id: item.id, ok: false, error: "手動款" });
        continue;
      }
      try {
        const quote = await fetchQuote(item);
        if (!quote) {
          results.push({ id: item.id, ok: false, error: "抓不到價錢" });
          continue;
        }
        const now = new Date().toISOString();
        const changed = item.price.amount !== quote.amount;
        item.price.amount = quote.amount;
        item.price.updatedAt = now;
        if (quote.currency) item.price.currency = quote.currency;
        if (item.variant) item.variant.available = quote.available;
        if (changed) {
          item.history.push({
            date: now.slice(0, 10),
            amount: quote.amount,
            currency: item.price.currency,
            source: "auto",
          });
          item.history = item.history.slice(-180);
        }
        item.fit = item.category === "jewellery" ? fitOf(item) : undefined;
        results.push({ id: item.id, ok: true, amount: quote.amount, changed });
      } catch (e) {
        results.push({ id: item.id, ok: false, error: String(e) });
      }
      if (!body.id) await new Promise((r) => setTimeout(r, 1200));
    }

    await putItems(items, gh, `price check: ${results.filter((r) => r.ok).length}/${results.length}`);
    return NextResponse.json({ ok: true, results });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
