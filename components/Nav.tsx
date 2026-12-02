"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "清單", ico: "◎" },
  { href: "/drops", label: "減價", ico: "↓" },
  { href: "/add", label: "加入", ico: "＋" },
  { href: "/settings", label: "設定", ico: "⋯" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="bottom">
      <div className="inner">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} data-active={active}>
              <span className="ico" aria-hidden>{t.ico}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
