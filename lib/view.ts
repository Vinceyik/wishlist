import type { Item } from "./types";

export function lastDelta(item: Item): number | null {
  const h = item.history;
  if (h.length < 2) return null;
  const prev = h[h.length - 2].amount;
  const now = h[h.length - 1].amount;
  if (!prev) return null;
  return ((now - prev) / prev) * 100;
}

export function lowest(item: Item): number | null {
  if (!item.history.length) return item.price.amount;
  return Math.min(...item.history.map((h) => h.amount));
}

export function money(amount: number | null | undefined, currency: string): string {
  if (amount == null) return "—";
  const n = amount % 1 === 0 ? amount.toLocaleString() : amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency} ${n}`;
}

export function dropItems(items: Item[]): Array<{ item: Item; pct: number }> {
  return items
    .map((item) => ({ item, pct: lastDelta(item) }))
    .filter((x): x is { item: Item; pct: number } => x.pct !== null && x.pct < 0)
    .sort((a, b) => a.pct - b.pct);
}

export const CATEGORY_LABEL: Record<string, string> = {
  jewellery: "首飾",
  clothing: "衫",
  electronics: "電子",
  other: "其他",
};

export const STATUS_LABEL: Record<string, string> = {
  watching: "觀察中",
  "to-buy": "想買",
  bought: "已買",
  passed: "放棄",
};
