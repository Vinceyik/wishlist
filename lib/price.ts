import type { Item, PriceSource } from "./types";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

export interface Quote {
  amount: number;
  currency?: string;
  available: boolean;
  variantLabel?: string;
}

export function detectSource(url?: string): PriceSource {
  if (!url) return { kind: "manual" };
  try {
    const u = new URL(url);
    const m = u.pathname.match(/\/products\/([^/?#]+)/);
    if (m) return { kind: "shopify", base: u.origin, handle: m[1] };
    return { kind: "jsonld", url };
  } catch {
    return { kind: "manual" };
  }
}

const norm = (s: string) =>
  s.toLowerCase().replace(/["'”″]/g, "").replace(/\binches?\b|\bin\b/g, "").replace(/\s+/g, "");

/** Pick the variant the item is pinned to, else the first one in stock. */
function pickVariant(variants: any[], label?: string) {
  if (!Array.isArray(variants) || variants.length === 0) return undefined;
  if (label) {
    const want = norm(label);
    const hit = variants.find((v) => norm(String(v.title ?? "")) === want) ||
      variants.find((v) => norm(String(v.title ?? "")).includes(want));
    if (hit) return hit;
  }
  return variants.find((v) => v.available) ?? variants[0];
}

async function get(url: string, viaProxy = false): Promise<string | null> {
  const target = viaProxy ? `https://r.jina.ai/${url}` : url;
  try {
    const res = await fetch(target, {
      headers: { "User-Agent": UA, Accept: "text/html,application/json;q=0.9" },
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function shopifyQuote(src: Extract<PriceSource, { kind: "shopify" }>, label?: string): Promise<Quote | null> {
  const url = `${src.base}/products/${src.handle}.js`;
  let text = await get(url);
  if (!text || !text.trim().startsWith("{")) text = await get(url, true);
  if (!text) return null;
  const start = text.indexOf('{"id"');
  if (start < 0) return null;
  try {
    const data = JSON.parse(text.slice(start));
    const v = pickVariant(data.variants, label);
    if (!v) return null;
    return {
      amount: Number(v.price) / 100,
      available: Boolean(v.available),
      variantLabel: String(v.title ?? ""),
    };
  } catch {
    return null;
  }
}

function findProduct(node: unknown): any | null {
  if (!node || typeof node !== "object") return null;
  const n = node as any;
  if (Array.isArray(n)) {
    for (const x of n) {
      const p = findProduct(x);
      if (p) return p;
    }
    return null;
  }
  if (n["@type"] === "Product") return n;
  if (n["@graph"]) return findProduct(n["@graph"]);
  return null;
}

async function jsonldQuote(src: Extract<PriceSource, { kind: "jsonld" }>): Promise<Quote | null> {
  let html = await get(src.url);
  if (!html || html.length < 800) html = await get(src.url, true);
  if (!html) return null;
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  for (const b of blocks) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(b[1].trim());
    } catch {
      continue;
    }
    const product = findProduct(parsed);
    const offer = product?.offers;
    if (!offer) continue;
    const o = Array.isArray(offer) ? offer[0] : offer;
    const amount = Number(o?.price ?? o?.lowPrice);
    if (!Number.isFinite(amount)) continue;
    const avail = String(o?.availability ?? "");
    return {
      amount,
      currency: o?.priceCurrency ? String(o.priceCurrency) : undefined,
      available: avail ? /InStock|PreOrder|BackOrder/i.test(avail) : true,
    };
  }
  // last resort: og:price meta tags
  const p = html.match(/property="product:price:amount"\s+content="([\d.]+)"/);
  const c = html.match(/property="product:price:currency"\s+content="([A-Z]{3})"/);
  if (p) return { amount: Number(p[1]), currency: c?.[1], available: true };
  return null;
}

export async function fetchQuote(item: Item): Promise<Quote | null> {
  const src = item.price.source;
  if (src.kind === "shopify") return shopifyQuote(src, item.variant?.label);
  if (src.kind === "jsonld") return jsonldQuote(src);
  return null;
}
