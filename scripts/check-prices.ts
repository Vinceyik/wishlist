/**
 * Daily price check. Runs inside GitHub Actions with the repo checked out,
 * so it reads and writes data/items.json directly and commits nothing itself.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Item } from "../lib/types";
import { fetchQuote } from "../lib/price";
import { decideAlert } from "../lib/alert";

const FILE = "data/items.json";
const BOT = process.env.TELEGRAM_BOT_TOKEN;
const CHAT = process.env.TELEGRAM_CHAT_ID;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function telegram(text: string): Promise<boolean> {
  if (!BOT || !CHAT) return false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${BOT}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: CHAT, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return true;
      console.log(`telegram http ${res.status}`);
    } catch (e) {
      console.log(`telegram attempt ${attempt + 1} failed: ${e instanceof Error ? e.message : e}`);
    }
    await sleep(4000 * (attempt + 1));
  }
  return false;
}

async function main() {
  const items = JSON.parse(readFileSync(FILE, "utf8")) as Item[];
  const today = new Date().toISOString();
  const alerts: string[] = [];
  let ok = 0;
  let failed = 0;
  let skipped = 0;

  for (const item of items) {
    if (item.price.source.kind === "manual") {
      skipped++;
      continue;
    }
    try {
      const quote = await fetchQuote(item);
      if (!quote) {
        failed++;
        console.log(`✗ ${item.brand} ${item.name}: no quote`);
        continue;
      }

      const decision = decideAlert(item, quote.amount, quote.available);

      if (item.variant) item.variant.available = quote.available;
      if (quote.currency) item.price.currency = quote.currency;

      const changed = item.price.amount !== quote.amount;
      if (changed) {
        item.history.push({
          date: today.slice(0, 10),
          amount: quote.amount,
          currency: item.price.currency,
          source: "auto",
        });
        item.history = item.history.slice(-180);
      }
      item.price.amount = quote.amount;
      item.price.updatedAt = today;

      if (decision.alert && decision.message) {
        alerts.push(decision.message);
        item.lastAlertAt = today;
        item.lastAlertPrice = quote.amount;
      }
      ok++;
      console.log(`✓ ${item.brand} ${item.name}: ${quote.amount}${changed ? " (changed)" : ""}`);
    } catch (e) {
      failed++;
      console.log(`✗ ${item.brand} ${item.name}: ${e instanceof Error ? e.message : e}`);
    }
    await sleep(1500);
  }

  writeFileSync(FILE, JSON.stringify(items, null, 1) + "\n");

  // at most 3 messages a day, then a summary line
  let sent = 0;
  for (const m of alerts.slice(0, 3)) if (await telegram(m)) sent++;
  if (alerts.length > 3) await telegram(`另外 ${alerts.length - 3} 件都跌價，開網站睇。`);
  if (alerts.length && sent === 0) console.log("⚠ 有跌價但 Telegram 送不出");

  console.log(`\nchecked ${ok}, failed ${failed}, manual ${skipped}, alerts ${alerts.length}`);
  if (failed > ok) {
    console.error("多數抓取失敗，可能被擋或者改版");
    process.exitCode = 1;
  }
}

main();
