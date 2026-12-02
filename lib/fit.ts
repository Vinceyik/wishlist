import { PROFILE, type Fit, type FitVerdict, type Item } from "./types";

const rank: Record<FitVerdict, number> = { good: 0, try: 1, avoid: 2 };

/**
 * Rules are deliberately simple and explainable: every verdict carries the
 * reasons that produced it, so the list never argues with you silently.
 */
export function fitOf(item: Item): Fit {
  const reasons: string[] = [];
  let verdict: FitVerdict = "good";

  const bump = (v: FitVerdict) => {
    if (rank[v] > rank[verdict]) verdict = v;
  };

  const a = item.attrs ?? {};
  const isBracelet = item.category === "jewellery" && /手鍊|手鐲|bracelet|bangle|cuff/i.test(item.specs.join(" ") + item.name);
  const isNecklace = item.category === "jewellery" && /項鍊|necklace|chain/i.test(item.specs.join(" ") + item.name) && !isBracelet;

  if (typeof a.widthMm === "number") {
    if (a.widthMm <= PROFILE.braceletMaxMm) {
      reasons.push(`${a.widthMm}mm 在 2–3.5mm 黃金區間`);
    } else if (a.widthMm <= PROFILE.braceletHardMaxMm) {
      reasons.push(`${a.widthMm}mm 略粗，屬上限，建議試戴`);
      bump("try");
    } else {
      reasons.push(`${a.widthMm}mm 超過 4.75mm，對 170cm 會壓身高`);
      bump("avoid");
    }
  }

  if (typeof a.lengthIn === "number") {
    if (isBracelet) {
      if (a.lengthIn >= 6.5 && a.lengthIn <= 7.25) {
        reasons.push(`${a.lengthIn}" 貼合你的 7.0" 手腕`);
      } else if (a.lengthIn >= 7.5) {
        reasons.push(`${a.lengthIn}" 對你偏長，需要改短或另選尺碼`);
        bump("try");
      } else {
        reasons.push(`${a.lengthIn}" 偏緊`);
        bump("try");
      }
    } else if (isNecklace) {
      if (a.lengthIn >= PROFILE.necklaceMinIn && a.lengthIn <= PROFILE.necklaceMaxIn) {
        reasons.push(`${a.lengthIn}" 落在 18–20.5" 區間`);
      } else {
        reasons.push(`${a.lengthIn}" 不在 18–20.5" 區間`);
        bump("try");
      }
    }
  }

  if (a.finish === "brushed" || a.finish === "oxidised") {
    reasons.push("霧面／氧化處理，減少冷銀高光對偏黃膚色的反差");
  } else if (a.finish === "polished") {
    reasons.push("拋光鏡面，大面積高光會顯黃，最好配暖金或選細版");
    bump("try");
  }

  if (a.hasVisibleLogo) {
    reasons.push("有明顯 Logo，與你「無顯眼 Logo」的取向相反");
    bump("avoid");
  }

  if (item.variant && item.variant.available === false) {
    reasons.push("你釘死的尺碼目前缺貨");
    bump("try");
  }

  if (item.price.target && item.price.amount && item.price.amount <= item.price.target) {
    reasons.push(`現價 ${item.price.amount} 已到你目標價 ${item.price.target}`);
  }

  if (reasons.length === 0) reasons.push("未夠資料判斷，先記錄");
  return { verdict, reasons };
}

export function fitLabel(v: FitVerdict): string {
  return v === "good" ? "襯你" : v === "try" ? "要試戴" : "唔建議";
}
