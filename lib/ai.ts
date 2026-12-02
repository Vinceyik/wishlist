const API_BASE = "https://opencode.ai/inference/go/openai/v1";
const MODEL = process.env.OPENCODE_VISION_MODEL || "deepseek-v4.1-flash";

export interface Draft {
  brand?: string;
  name?: string;
  nameZh?: string;
  category?: "jewellery" | "clothing" | "electronics" | "other";
  url?: string;
  specs?: string[];
  widthMm?: number | null;
  lengthIn?: number | null;
  finish?: "polished" | "brushed" | "oxidised" | "unknown";
  material?: string;
  hasVisibleLogo?: boolean | null;
  price?: number | null;
  currency?: string | null;
  uncertain?: string[];
}

const SCHEMA = `{
  "brand": "品牌",
  "name": "產品名（原文）",
  "nameZh": "中文短描述，10 字內",
  "category": "jewellery | clothing | electronics | other",
  "specs": ["最多 3 個規格短語，例如 2.9mm / 7.0\\" / 925 銀"],
  "widthMm": 數字或 null,
  "lengthIn": 數字或 null,
  "finish": "polished | brushed | oxidised | unknown",
  "material": "材質或 null",
  "hasVisibleLogo": true / false / null,
  "price": 數字或 null,
  "currency": "HKD / GBP / USD / EUR / JPY 或 null",
  "uncertain": ["唔確定的欄位，一句講清楚"]
}`;

const SYSTEM = `你係幫人記錄「想買清單」的助手。輸出會直接存入資料庫，所以只可以輸出一個 JSON object，
唔可以有解釋、前言、markdown fence。

${SCHEMA}

規則：
1. 睇唔到或者原文冇寫，就填 null，唔准估。價錢尤其唔准估。
2. widthMm 係鏈寬／手鐲闊度（毫米）；lengthIn 係長度（吋）。有 cm 就換算成吋（1 吋 = 2.54cm）。
3. finish：霧面／拉絲／刷色 → brushed；復古／氧化／做舊 → oxidised；光面／拋光 → polished；睇唔出 → unknown。
4. 如果係首飾以外（衫、電子產品），widthMm / lengthIn / finish 填 null。
5. 所有文字用繁體中文（品牌同產品名保留原文）。
6. 圖片只影到包裝或價牌，就照抽你能夠確定的欄位，其餘 null。`;

async function chat(key: string, messages: unknown[]): Promise<string> {
  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: MODEL, messages, temperature: 0.1 }),
    signal: AbortSignal.timeout(55_000),
  });
  if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return json.choices?.[0]?.message?.content ?? "";
}

function parseJson(text: string): Draft {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s < 0 || e < 0) throw new Error("AI 沒有回傳 JSON");
  return JSON.parse(text.slice(s, e + 1)) as Draft;
}

async function pageText(url: string): Promise<string> {
  for (const target of [url, `https://r.jina.ai/${url}`]) {
    try {
      const res = await fetch(target, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(30_000),
        cache: "no-store",
      });
      if (!res.ok) continue;
      const raw = await res.text();
      if (target.includes("r.jina.ai")) return raw.slice(0, 12_000);
      const text = raw
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (text.length > 200) return text.slice(0, 12_000);
    } catch {
      /* try next */
    }
  }
  throw new Error("抓不到頁面");
}

export async function extractFromUrl(key: string, url: string): Promise<Draft> {
  const text = await pageText(url);
  const out = await chat(key, [
    { role: "system", content: SYSTEM },
    { role: "user", content: `以下是產品頁內容，請抽出資料。產品頁網址：${url}\n\n${text}` },
  ]);
  return { ...parseJson(out), url };
}

export async function extractFromImages(key: string, images: string[]): Promise<Draft> {
  const out = await chat(key, [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: [
        { type: "text", text: "以下係我在店舖影的相，請抽出這件產品的資料。" },
        ...images.map((url) => ({ type: "image_url", image_url: { url } })),
      ],
    },
  ]);
  return parseJson(out);
}
