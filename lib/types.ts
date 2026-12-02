export type Category = "jewellery" | "clothing" | "electronics" | "other";

export type Status = "watching" | "to-buy" | "bought" | "passed";

export type PriceSource =
  | { kind: "shopify"; base: string; handle: string }
  | { kind: "jsonld"; url: string }
  | { kind: "manual" };

export type FitVerdict = "good" | "try" | "avoid";

export interface Fit {
  verdict: FitVerdict;
  reasons: string[];
}

export interface PricePoint {
  date: string; // YYYY-MM-DD
  amount: number;
  currency: string;
  source: "auto" | "manual";
}

export interface Item {
  id: string;
  category: Category;
  brand: string;
  name: string;
  nameZh?: string;
  url?: string;
  image?: string; // photos/<id>.jpg
  specs: string[];
  attrs?: {
    widthMm?: number;
    lengthIn?: number;
    finish?: "polished" | "brushed" | "oxidised" | "unknown";
    material?: string;
    hasVisibleLogo?: boolean;
  };
  variant?: { label: string; available: boolean };
  price: {
    currency: string;
    amount: number | null;
    target?: number | null;
    source: PriceSource;
    updatedAt: string;
  };
  history: PricePoint[];
  status: Status;
  alertEligible: boolean;
  note?: string;
  fit?: Fit;
  createdAt: string;
  updatedAt: string;
  lastAlertAt?: string;
  lastAlertPrice?: number | null;
}

export interface Profile {
  heightCm: number;
  wristIn: number;
  braceletMinMm: number;
  braceletMaxMm: number;
  braceletHardMaxMm: number;
  necklaceMinIn: number;
  necklaceMaxIn: number;
  preferFinish: Array<"brushed" | "oxidised" | "polished">;
}

export const PROFILE: Profile = {
  heightCm: 170,
  wristIn: 7.0,
  braceletMinMm: 2,
  braceletMaxMm: 3.5,
  braceletHardMaxMm: 4.75,
  necklaceMinIn: 18,
  necklaceMaxIn: 20.5,
  preferFinish: ["brushed", "oxidised"],
};
