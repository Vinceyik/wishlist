"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Draft = {
  brand?: string; name?: string; nameZh?: string; category?: string; url?: string;
  specs?: string[]; widthMm?: number | null; lengthIn?: number | null;
  finish?: string; material?: string; hasVisibleLogo?: boolean | null;
  price?: number | null; currency?: string | null; uncertain?: string[];
};

async function compress(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1400;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function AddPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [photo, setPhoto] = useState<string>("");
  const [draft, setDraft] = useState<Draft>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [nameZh, setNameZh] = useState("");
  const [category, setCategory] = useState("jewellery");
  const [specs, setSpecs] = useState("");
  const [width, setWidth] = useState("");
  const [length, setLength] = useState("");
  const [finish, setFinish] = useState("unknown");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("HKD");
  const [target, setTarget] = useState("");

  function apply(d: Draft) {
    setDraft(d);
    setBrand(d.brand ?? "");
    setName(d.name ?? "");
    setNameZh(d.nameZh ?? "");
    setCategory(d.category ?? "jewellery");
    setSpecs((d.specs ?? []).join(" / "));
    setWidth(d.widthMm != null ? String(d.widthMm) : "");
    setLength(d.lengthIn != null ? String(d.lengthIn) : "");
    setFinish(d.finish ?? "unknown");
    setPrice(d.price != null ? String(d.price) : "");
    setCurrency(d.currency ?? "HKD");
    if (d.url) setUrl(d.url);
  }

  function key(): string {
    return localStorage.getItem("ai_key") ?? "";
  }
  function token(): string {
    return localStorage.getItem("gh_token") ?? "";
  }

  async function extractUrl() {
    if (!url) return;
    setBusy(true); setMsg("讀取產品頁…");
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-ai-key": key() },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "失敗");
      apply(json.draft);
      setMsg("已抽出，請核對");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
    } finally { setBusy(false); }
  }

  async function onPhoto(f: File) {
    setBusy(true); setMsg("壓縮相片…");
    try {
      const dataUrl = await compress(f);
      setPhoto(dataUrl);
      setMsg("辨識中…");
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-ai-key": key() },
        body: JSON.stringify({ images: [dataUrl] }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "失敗");
      apply(json.draft);
      setMsg("已抽出，請核對");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
    } finally { setBusy(false); }
  }

  async function save() {
    if (!token()) { setMsg("先去「設定」貼上 GitHub token"); return; }
    setBusy(true); setMsg("儲存中…");
    try {
      const body = {
        photo: photo || undefined,
        item: {
          category,
          brand,
          name,
          nameZh: nameZh || undefined,
          url: url || undefined,
          specs: specs.split(/\s*[\/|,，]\s*/).filter(Boolean).slice(0, 4),
          attrs: {
            widthMm: width ? Number(width) : undefined,
            lengthIn: length ? Number(length) : undefined,
            finish: finish as "polished" | "brushed" | "oxidised" | "unknown",
          },
          price: {
            currency,
            amount: price ? Number(price) : null,
            target: target ? Number(target) : null,
          },
          status: "watching",
        },
      };
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-gh-token": token() },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "失敗");
      router.push(`/item/${json.item.id}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
      setBusy(false);
    }
  }

  const uncertain = useMemo(() => draft.uncertain?.filter(Boolean) ?? [], [draft]);

  return (
    <>
      <header className="top">
        <div className="inner"><h1>加入</h1><div className="links"><Link href="/settings">設定</Link></div></div>
      </header>

      <div className="wrap">
        <div className="panel">
          <h3>由連結</h3>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="貼上產品網址" inputMode="url" />
            <button className="primary" onClick={extractUrl} disabled={busy || !url}>抽取</button>
          </div>
        </div>

        <div className="panel">
          <h3>由相片</h3>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onPhoto(f); }} />
          <button className="gold" onClick={() => fileRef.current?.click()} disabled={busy}>影相 / 揀相</button>
          {photo ? <img src={photo} alt="" style={{ width: "100%", borderRadius: 10, marginTop: 10 }} /> : null}
        </div>

        {msg ? <p className="muted small">{msg}</p> : null}
        {uncertain.length ? (
          <p className="muted small">AI 唔肯定：{uncertain.join("；")}</p>
        ) : null}

        <div className="panel">
          <h3>核對資料</h3>
          <div className="form">
            <div className="row2">
              <label className="field">品牌<input value={brand} onChange={(e) => setBrand(e.target.value)} /></label>
              <label className="field">類別
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="jewellery">首飾</option>
                  <option value="clothing">衫</option>
                  <option value="electronics">電子</option>
                  <option value="other">其他</option>
                </select>
              </label>
            </div>
            <label className="field">品名<input value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="field">中文描述<input value={nameZh} onChange={(e) => setNameZh(e.target.value)} /></label>
            <label className="field">規格（用 / 分隔）<input value={specs} onChange={(e) => setSpecs(e.target.value)} placeholder="2.9mm / 7.0&quot; / 925 銀" /></label>
            <div className="row2">
              <label className="field">鏈寬 mm<input inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} /></label>
              <label className="field">長度 吋<input inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} /></label>
            </div>
            <div className="row2">
              <label className="field">表面
                <select value={finish} onChange={(e) => setFinish(e.target.value)}>
                  <option value="unknown">未知</option>
                  <option value="brushed">霧面／拉絲</option>
                  <option value="oxidised">氧化／做舊</option>
                  <option value="polished">拋光</option>
                </select>
              </label>
              <label className="field">貨幣
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {["HKD", "GBP", "USD", "EUR", "JPY", "TWD"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="row2">
              <label className="field">現價<input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
              <label className="field">目標價<input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
            </div>
            <label className="field">產品網址<input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" /></label>
            <button className="primary" onClick={save} disabled={busy || !brand || !name}>儲存</button>
          </div>
        </div>
      </div>
    </>
  );
}
