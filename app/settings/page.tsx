"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [token, setToken] = useState("");
  const [aiKey, setAiKey] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setToken(localStorage.getItem("gh_token") ?? "");
    setAiKey(localStorage.getItem("ai_key") ?? "");
  }, []);

  function save() {
    localStorage.setItem("gh_token", token.trim());
    localStorage.setItem("ai_key", aiKey.trim());
    setMsg("已存在這部裝置");
    setTimeout(() => setMsg(""), 2500);
  }

  async function test() {
    setMsg("測試中…");
    try {
      const res = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${token.trim()}` },
      });
      if (!res.ok) throw new Error(`token 無效（${res.status}）`);
      const u = await res.json();
      setMsg(`OK：${u.login}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失敗");
    }
  }

  return (
    <>
      <header className="top">
        <div className="inner"><h1>設定<span>只存這部裝置</span></h1></div>
      </header>

      <div className="wrap">
        <div className="panel">
          <h3>GitHub token（寫入用）</h3>
          <label className="field">
            fine-grained token，只授權 `Vinceyik/wishlist`
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_..." />
          </label>
          <div className="actions">
            <button onClick={test} disabled={!token}>測試</button>
            <a className="btn" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
              去開 token
            </a>
          </div>
          <p className="muted small" style={{ marginBottom: 0 }}>
            權限只需 Repository access → 只選 `wishlist` → Contents: Read and write。
          </p>
        </div>

        <div className="panel">
          <h3>AI key（抽資料用）</h3>
          <label className="field">
            OpenCode API key
            <input type="password" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="oc_sk_..." />
          </label>
          <p className="muted small" style={{ marginBottom: 0 }}>
            用嚟由相片或產品頁抽出品牌、價錢、尺碼。只存喺呢部機。
          </p>
        </div>

        <div className="actions">
          <button className="primary" onClick={save}>儲存</button>
        </div>
        {msg ? <p className="muted small">{msg}</p> : null}

        <div className="panel">
          <h3>關於</h3>
          <p className="muted small" style={{ marginBottom: 0 }}>
            資料存在 GitHub repo `Vinceyik/wishlist` 的 `data/items.json`，每次改動都有版本紀錄。
            網站公開，只有寫入要 token。
          </p>
        </div>
      </div>
    </>
  );
}
