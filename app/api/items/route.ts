import { NextResponse } from "next/server";
import { getItems, upsertItem } from "@/lib/github";
import { fitOf } from "@/lib/fit";
import { newId } from "@/lib/id";
import { detectSource } from "@/lib/price";
import type { Item } from "@/lib/types";

export const dynamic = "force-dynamic";

function token(req: Request): string {
  const t = req.headers.get("x-gh-token");
  if (!t) throw new Error("NO_TOKEN");
  return t;
}

export async function GET() {
  try {
    return NextResponse.json(await getItems());
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let gh: string;
  try {
    gh = token(req);
  } catch {
    return NextResponse.json({ error: "未設定 GitHub token" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { item: Partial<Item>; photo?: string };
    const now = new Date().toISOString();
    const id = body.item.id || newId();

    const item: Item = {
      id,
      category: body.item.category ?? "other",
      brand: (body.item.brand ?? "").trim() || "未命名",
      name: (body.item.name ?? "").trim() || "未命名",
      nameZh: body.item.nameZh,
      url: body.item.url,
      image: body.item.image,
      specs: body.item.specs ?? [],
      attrs: body.item.attrs,
      variant: body.item.variant,
      price: {
        currency: body.item.price?.currency || "HKD",
        amount: body.item.price?.amount ?? null,
        target: body.item.price?.target ?? null,
        source: body.item.price?.source ?? detectSource(body.item.url),
        updatedAt: now,
      },
      history: body.item.history ?? [],
      status: body.item.status ?? "watching",
      alertEligible: body.item.alertEligible ?? true,
      note: body.item.note,
      createdAt: body.item.createdAt ?? now,
      updatedAt: now,
    };

    if (item.price.amount != null && item.history.length === 0) {
      item.history.push({
        date: now.slice(0, 10),
        amount: item.price.amount,
        currency: item.price.currency,
        source: "manual",
      });
    }

    item.fit = item.category === "jewellery" ? fitOf(item) : undefined;
    await upsertItem(item, gh);
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
