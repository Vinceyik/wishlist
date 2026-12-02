# 想買清單（Wishlist）

**Live：https://wishlist-vinceyik.vercel.app**（加到手機主畫面）


我感興趣的東西集中在一個地方：首飾、之後的衫和電子產品。每件記住相、規格、價錢走勢；
跌價會經 Telegram 通知。手機加到主畫面就似 app。

## 佢點運作

- 資料係 repo 內的 `data/items.json`（純文字，有 git 版本紀錄），相在 `data/photos/`。
- 網站公開，讀取唔需要 token；**寫入**（加貨、改價、改狀態）要每部裝置貼一次 fine-grained token。
- 加貨：貼產品 link 或影一張相 → AI 抽品牌／價錢／尺碼 → 核對後存入。
- 首飾會用固定規則評分（2–3.5mm、7.0"、霧面／氧化、無 Logo），結論連理由一齊顯示。
- 每日 08:17（HKT）GitHub Actions 自動抓價，跌價就發 Telegram。

## 一次性設定

### 1. GitHub token（每部裝置一次）

GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate new token：

- Repository access：**Only select repositories** → `Vinceyik/wishlist`
- Permissions → **Contents: Read and write**

開網站 → 右下「設定」→ 貼上 → 測試 → 儲存。

### 2. AI key（抽資料用）

「設定」頁貼上 OpenCode API key（`oc_sk_...`）。只存喺你部機。

### 3. 開啟每日自動抓價（一次性）

Repo 內的 `docs/price-check.yml` 就是 workflow。GitHub 網頁：
**Add file → Create new file** → 檔名打 `.github/workflows/prices.yml` → 貼上該檔內容 → Commit。
（Vercel 已連接這個 repo，之後每次 push 都會自動重新部署。）

### 4. Telegram 通知（一次性）

1. Telegram 找 `@BotFather` → `/newbot` → 拿 **bot token**。
2. 同你個 bot 講一句嘢，然後開
   `https://api.telegram.org/bot<TOKEN>/getUpdates` 找 `chat.id`。
3. 去 repo → Settings → Secrets and variables → Actions，加兩個 secret：
   `TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`。

### 5. 部署（已完成）

已部署在 Vercel，並連接 GitHub：push 到 `main` 會自動部署。


## 本機開發

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # 手動跑一次抓價（會改 data/items.json）
```

本機開發時讀 `data/items.json`；生產環境讀 GitHub raw。

## 資料格式

`data/items.json` 係一個 array，每件：

| 欄位 | 意思 |
|---|---|
| `id` | 8 字元 id，亦是相片檔名 |
| `category` | `jewellery` / `clothing` / `electronics` / `other` |
| `attrs` | `widthMm`、`lengthIn`、`finish`、`hasVisibleLogo` |
| `variant` | 釘死追蹤的尺碼（手鍊 7.0"、項鍊 20.5"、戒指 M） |
| `price.source` | `shopify` / `jsonld` / `manual` |
| `history` | 價格記錄，最多 180 點 |
| `alertEligible` | `false` 代表只作紀錄、不追價 |

## 抓價的三層退路

1. Shopify：`/products/<handle>.js`，按尺碼標籤揀 variant。
2. JSON-LD：讀產品頁的 `Product.offers.price`。
3. 手動：抓不到就標 `manual`，在店裡按一下輸入價錢。

抓不到就當抓不到，**不會估價**。
