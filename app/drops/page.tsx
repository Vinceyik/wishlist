import Link from "next/link";
import { getItems, photoUrl } from "@/lib/github";
import { dropItems, money } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function DropsPage() {
  const drops = dropItems(await getItems());

  return (
    <>
      <header className="top">
        <div className="inner"><h1>減價<span>{drops.length} 件</span></h1><div className="links"><Link href="/">清單</Link></div></div>
      </header>

      <div className="wrap">
        {drops.length === 0 ? (
          <div className="empty">
            <b>暫時冇減價</b>
            每日會自動 check 一次；你也可以在每件東西的頁面按「自動抓價」。
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
            {drops.map(({ item, pct }) => {
              const img = photoUrl(item.image);
              return (
                <Link key={item.id} href={`/item/${item.id}`} className="panel"
                  style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 0 }}>
                  <div style={{ width: 64, height: 64, borderRadius: 10, overflow: "hidden", background: "#f2efe9", flex: "none" }}>
                    {img ? <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="brand" style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)" }}>{item.brand}</div>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{item.name}</div>
                    <div className="muted small">
                      {money(item.price.amount, item.price.currency)}
                      {item.price.target ? ` · 目標 ${money(item.price.target, item.price.currency)}` : ""}
                    </div>
                  </div>
                  <span className="badge drop">↓ {Math.abs(pct).toFixed(0)}%</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
