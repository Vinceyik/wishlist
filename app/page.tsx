import Link from "next/link";
import { getItems, photoUrl } from "@/lib/github";
import { CATEGORY_LABEL, dropItems, lastDelta, money } from "@/lib/view";
import { fitLabel, fitOf } from "@/lib/fit";

export const dynamic = "force-dynamic";

type Search = { cat?: string; view?: string };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const { cat = "all", view = "active" } = await searchParams;
  const all = await getItems();
  const drops = dropItems(all);

  let items = all;
  if (cat !== "all") items = items.filter((i) => i.category === cat);
  if (view === "active") items = items.filter((i) => i.status === "watching" || i.status === "to-buy");
  if (view === "drops") items = drops.map((d) => d.item);
  if (view === "bought") items = items.filter((i) => i.status === "bought");

  const q = (next: Partial<Search>) => {
    const p = new URLSearchParams({ cat, view, ...next } as Record<string, string>);
    return `/?${p.toString()}`;
  };

  return (
    <>
      <header className="top">
        <div className="inner">
          <h1>
            想買清單<span>{all.length} 件</span>
          </h1>
          <div className="links">
            <Link href="/drops">減價 {drops.length}</Link>
          </div>
        </div>
      </header>

      <div className="wrap">
        <div className="filters">
          {[
            ["all", "全部"],
            ["jewellery", "首飾"],
            ["clothing", "衫"],
            ["electronics", "電子"],
            ["other", "其他"],
          ].map(([k, label]) => (
            <Link key={k} className="chip" aria-pressed={cat === k} href={q({ cat: k })}>
              {label}
            </Link>
          ))}
        </div>
        <div className="filters" style={{ paddingTop: 4 }}>
          {[
            ["active", "觀察中"],
            ["drops", "減價"],
            ["all", "全部"],
            ["bought", "已買"],
          ].map(([k, label]) => (
            <Link key={k} className="chip" aria-pressed={view === k} href={q({ view: k })}>
              {label}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="empty">
            <b>仲未有嘢</b>
            見到想買嘅，按下面「加入」，貼條 link 或者影張相。
          </div>
        ) : (
          <div className="grid">
            {items.map((item) => {
              const d = lastDelta(item);
              const img = photoUrl(item.image);
              return (
                <Link key={item.id} className="card" href={`/item/${item.id}`}>
                  <div className="thumb">{img ? <img src={img} alt="" loading="lazy" /> : null}</div>
                  <div className="meta">
                    <span className="brand">{item.brand}</span>
                    <span className="name">{item.name}</span>
                    <span className="price">
                      {money(item.price.amount, item.price.currency)}
                      {d !== null && d < 0 ? <s>{d.toFixed(0)}%</s> : null}
                    </span>
                    <span style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>
                      {item.category === "jewellery" ? (
                        <span className={`badge ${fitOf(item).verdict}`}>{fitLabel(fitOf(item).verdict)}</span>
                      ) : null}
                      {d !== null && d < 0 ? <span className="badge drop">減 {Math.abs(d).toFixed(0)}%</span> : null}
                      {item.status === "bought" ? <span className="badge plain">已買</span> : null}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        <p className="muted small" style={{ marginTop: 22 }}>
          {CATEGORY_LABEL[cat] ?? "全部"} · 按右下「加入」新增
        </p>
      </div>
    </>
  );
}
