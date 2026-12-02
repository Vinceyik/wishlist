import { NextResponse } from "next/server";
import { deleteItem, getItems, putPhoto, upsertItem } from "@/lib/github";
import { fitOf } from "@/lib/fit";
import type { Item } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const gh = req.headers.get("x-gh-token");
  if (!gh) return NextResponse.json({ error: "未設定 GitHub token" }, { status: 401 });
  const { id } = await params;

  try {
    const body = (await req.json()) as Partial<Item> & { photo?: string; manualPrice?: number };
    const items = await getItems();
    const item = items.find((x) => x.id === id);
    if (!item) return NextResponse.json({ error: "找不到" }, { status: 404 });

    const now = new Date().toISOString();

    if (typeof body.manualPrice === "number" && Number.isFinite(body.manualPrice)) {
      item.price.amount = body.manualPrice;
      item.price.updatedAt = now;
      item.history.push({
        date: now.slice(0, 10),
        amount: body.manualPrice,
        currency: item.price.currency,
        source: "manual",
      });
      item.history = item.history.slice(-180);
    }

    if (body.status) item.status = body.status;
    if (body.note !== undefined) item.note = body.note;
    if (body.price?.target !== undefined) item.price.target = body.price.target;
    if (body.alertEligible !== undefined) item.alertEligible = body.alertEligible;
    if (body.variant?.label) item.variant = { ...item.variant, ...body.variant };
    if (body.attrs) item.attrs = { ...item.attrs, ...body.attrs };

    if (body.photo) {
      const base64 = body.photo.replace(/^data:image\/\w+;base64,/, "");
      item.image = await putPhoto(item.id, base64, gh);
    }

    item.updatedAt = now;
    item.fit = item.category === "jewellery" ? fitOf(item) : undefined;

    await upsertItem(item, gh);
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const gh = req.headers.get("x-gh-token");
  if (!gh) return NextResponse.json({ error: "未設定 GitHub token" }, { status: 401 });
  const { id } = await params;
  try {
    await deleteItem(id, gh);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
