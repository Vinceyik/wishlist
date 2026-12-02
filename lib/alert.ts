import type { Item } from "./types";

export interface AlertDecision {
  alert: boolean;
  reason?: "new-low" | "target" | "drop";
  deltaPct?: number;
  message?: string;
}

const today = () => new Date().toISOString().slice(0, 10);

export function decideAlert(item: Item, nextAmount: number, available: boolean): AlertDecision {
  if (!item.alertEligible) return { alert: false };
  if (!available) return { alert: false };
  if (item.status !== "watching" && item.status !== "to-buy") return { alert: false };

  const history = item.history ?? [];
  // first ever observation is a baseline, never an alert
  if (history.length === 0) return { alert: false };

  if (item.lastAlertPrice === nextAmount) return { alert: false };
  if (item.lastAlertAt && item.lastAlertAt.slice(0, 10) === today()) return { alert: false };

  const previous = item.price.amount ?? history[history.length - 1].amount;
  const lowest = Math.min(...history.map((h) => h.amount));
  const deltaPct = previous > 0 ? ((nextAmount - previous) / previous) * 100 : 0;

  let reason: AlertDecision["reason"];
  if (nextAmount < lowest) reason = "new-low";
  else if (item.price.target && previous > item.price.target && nextAmount <= item.price.target) reason = "target";
  else if (deltaPct <= -3) reason = "drop";

  if (!reason) return { alert: false };

  const fmt = (n: number) => `${item.price.currency} ${n.toLocaleString()}`;
  const bits = [`${fmt(previous)} → ${fmt(nextAmount)}（${deltaPct.toFixed(0)}%）`];
  if (reason === "new-low") bits.push("新低價");
  if (item.price.target && nextAmount <= item.price.target) bits.push(`低過你目標 ${fmt(item.price.target)}`);

  return {
    alert: true,
    reason,
    deltaPct,
    message: `📉 ${item.brand} ${item.name}\n${bits.join("｜")}\n${item.url ?? ""}`,
  };
}
