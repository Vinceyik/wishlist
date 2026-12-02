import Link from "next/link";
import { notFound } from "next/navigation";
import { getItem, photoUrl } from "@/lib/github";
import { fitLabel, fitOf } from "@/lib/fit";
import { lastDelta, lowest, money, CATEGORY_LABEL, STATUS_LABEL } from "@/lib/view";
import Sparkline from "@/components/Sparkline";
import ItemActions from "@/components/ItemActions";

export const dynamic = "force-dynamic";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getItem(id);
  if (!item) notFound();

  const img = photoUrl(item.image);
  const d = lastDelta(item);
  const low = lowest(item);
  const prev = item.history.length >= 2 ? item.history[item.history.length - 2].amount : null;

  return (
    <>
      <header className="top">
        <div className="inner">
          <h1>
            <Link href="/">←</Link>
            <span style={{ marginLeft: 10 }}>{item.brand}</span>
          </h1>
          <div className="links">
            <Link href="/drops">減價</Link>
          </div>
        </div>
      </header>

      <div className="wrap">
        {img ? <div className="hero"><img src={img} alt={item.name} /></div> : null}

        <div className="item-head">
          <div className="brand">{item.brand} · {CATEGORY_LABEL[item.category]}</div>
          <h2>{item.name}</h2>
          {item.nameZh ? <div className="zh">{item.nameZh}</div> : null}
        </div>

        <div className="priceline">
          <b>{money(item.price.amount, item.price.currency)}</b>
          {prev != null && item.price.amount != null && prev !== item.price.amount ? (
            <span className="was">之前 {money(prev, item.price.currency)}</span>
          ) : null}
          {d !== null ? (
            <span className="delta" style={{ color: d < 0 ? "var(--good)" : "var(--muted)" }}>
              {d < 0 ? "↓" : "↑"} {Math.abs(d).toFixed(1)}%
            </span>
          ) : null}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          {STATUS_LABEL[item.status]} · 歷史低價 {money(low, item.price.currency)}
          {item.price.target ? ` · 目標 ${money(item.price.target, item.price.currency)}` : ""}
          {item.variant ? ` · 追蹤尺碼 ${item.variant.label}${item.variant.available ? "" : "（缺貨）"}` : ""}
        </p>

        {item.category === "jewellery" ? (
          <div className="panel">
            <h3>襯唔襯你</h3>
            <span className={`badge ${fitOf(item).verdict}`}>{fitLabel(fitOf(item).verdict)}</span>
            <ul className="reasons" style={{ marginTop: 10 }}>
              {fitOf(item).reasons.map((r, i) => (
                <li key={i}><span className="dot" />{r}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="panel">
          <h3>價格走勢</h3>
          <Sparkline history={item.history} currency={item.price.currency} />
          {item.history.length ? (
            <table className="hist" style={{ marginTop: 10 }}>
              <tbody>
                {[...item.history].slice(-6).reverse().map((p, i) => (
                  <tr key={i}>
                    <td>{p.date}</td>
                    <td>{money(p.amount, p.currency)}</td>
                    <td>{p.source === "auto" ? "自動" : "手動"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>

        <ItemActions id={item.id} status={item.status} currency={item.price.currency} target={item.price.target ?? null} />

        {item.specs.length ? (
          <div className="panel">
            <h3>規格</h3>
            <dl className="kv">
              {item.specs.map((s, i) => (
                <div key={i} style={{ display: "contents" }}>
                  <dt>—</dt>
                  <dd>{s}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {item.note ? (
          <div className="panel">
            <h3>備註</h3>
            <p className="note">{item.note}</p>
          </div>
        ) : null}

        {item.url ? (
          <div className="panel">
            <h3>連結</h3>
            <a className="btn" href={item.url} target="_blank" rel="noreferrer">去官網睇 →</a>
          </div>
        ) : null}
      </div>
    </>
  );
}
