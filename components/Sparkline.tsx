import type { PricePoint } from "@/lib/types";

export default function Sparkline({ history, currency }: { history: PricePoint[]; currency: string }) {
  if (history.length < 2) {
    return <p className="muted small" style={{ margin: 0 }}>再記錄一次價錢就會有走勢。</p>;
  }
  const w = 320;
  const h = 64;
  const pad = 4;
  const values = history.map((p) => p.amount);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = (w - pad * 2) / (history.length - 1);
  const pts = history.map((p, i) => {
    const x = pad + i * step;
    const y = pad + (1 - (p.amount - min) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = values[values.length - 1];
  const first = values[0];
  const down = last < first;

  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img"
      aria-label={`價格由 ${first} 到 ${last} ${currency}`}>
      <polyline points={pts.join(" ")} fill="none" stroke={down ? "#2f6b4f" : "#7c756a"} strokeWidth="1.6"
        strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1].split(",")[0]} cy={pts[pts.length - 1].split(",")[1]} r="2.6"
        fill={down ? "#2f6b4f" : "#7c756a"} />
    </svg>
  );
}
