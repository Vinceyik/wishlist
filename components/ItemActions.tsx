"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("gh_token") ?? "";
}

export default function ItemActions({
  id,
  status,
  currency,
  target,
}: {
  id: string;
  status: string;
  currency: string;
  target?: number | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [price, setPrice] = useState("");
  const [tgt, setTgt] = useState(target != null ? String(target) : "");

  async function call(patch: Record<string, unknown>, label: string) {
    const token = getToken();
    if (!token) {
      setMsg("先去「設定」貼上 GitHub token");
      return;
    }
    setBusy(true);
    setMsg(label + "…");
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-gh-token": token },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "失敗");
      setMsg(label + " ✓");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(""), 2600);
    }
  }

  async function checkNow() {
    const token = getToken();
    if (!token) return setMsg("先去「設定」貼上 GitHub token");
    setBusy(true);
    setMsg("抓價中…");
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-gh-token": token },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      const r = json.results?.[0];
      setMsg(r?.ok ? `已更新：${currency} ${r.amount}` : (r?.error ?? "抓不到"));
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(""), 3000);
    }
  }

  return (
    <div className="panel">
      <h3>操作</h3>
      <div className="actions" style={{ marginTop: 0 }}>
        {[
          ["watching", "觀察中"],
          ["to-buy", "想買"],
          ["bought", "已買"],
          ["passed", "放棄"],
        ].map(([k, label]) => (
          <button key={k} aria-pressed={status === k} disabled={busy} onClick={() => call({ status: k }, label)}>
            {label}
          </button>
        ))}
      </div>

      <div className="row2" style={{ marginTop: 12 }}>
        <label className="field">
          手動輸入現價（{currency}）
          <input inputMode="decimal" value={price} placeholder="例如 1890" onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="field">
          目標價（{currency}）
          <input inputMode="decimal" value={tgt} placeholder="跌到呢個價通知我" onChange={(e) => setTgt(e.target.value)} />
        </label>
      </div>

      <div className="actions">
        <button
          className="primary"
          disabled={busy || !price}
          onClick={() => {
            const n = Number(price);
            if (Number.isFinite(n)) call({ manualPrice: n }, "記錄價錢");
            setPrice("");
          }}
        >
          記錄這個價
        </button>
        <button disabled={busy} onClick={checkNow}>自動抓價</button>
        <button
          disabled={busy || tgt === ""}
          onClick={() => {
            const n = Number(tgt);
            if (Number.isFinite(n)) call({ price: { target: n } }, "設定目標價");
          }}
        >
          存目標價
        </button>
      </div>
      {msg ? <p className="muted small" style={{ marginBottom: 0 }}>{msg}</p> : null}
    </div>
  );
}
