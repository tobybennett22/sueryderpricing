import type { BarcodeSymbology, ShopSettings } from "./types";

const CATEGORY_CODES: Record<string, { alpha: string; numeric: string }> = {
  Womenswear: { alpha: "WMN", numeric: "01" },
  Menswear: { alpha: "MNS", numeric: "02" },
  "Bric-a-Brac": { alpha: "BRC", numeric: "03" },
  Books: { alpha: "BKS", numeric: "04" },
  Media: { alpha: "MED", numeric: "05" },
  Toys: { alpha: "TOY", numeric: "06" },
  Accessories: { alpha: "ACC", numeric: "07" },
  Footwear: { alpha: "FTW", numeric: "08" },
  Homeware: { alpha: "HOM", numeric: "09" },
  Collectibles: { alpha: "COL", numeric: "10" },
};

/**
 * Returns the current ISO stock rotation week code (e.g. "WK49").
 */
export function getIsoWeekCode(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `WK${String(weekNo).padStart(2, "0")}`;
}

export function getCategoryAlphaCode(category: string): string {
  const exact = CATEGORY_CODES[category];
  if (exact) return exact.alpha;
  const cleaned = category.replace(/[^A-Za-z]/g, "").toUpperCase();
  return (cleaned.slice(0, 3) || "GEN").padEnd(3, "X");
}

export function getCategoryNumericCode(category: string): string {
  return CATEGORY_CODES[category]?.numeric ?? "99";
}

/**
 * Formats a GBP price to pence padded to 4 digits (e.g. £4.50 -> "0450").
 */
export function priceToPencePadded(priceGBP: number, digits = 4): string {
  const pence = Math.max(0, Math.round(priceGBP * 100));
  return String(pence).padStart(digits, "0");
}

/**
 * Computes a valid 13-digit EAN-13 barcode with standard GS1 check digit.
 * Uses UK in-store restricted prefix "20" + 2-digit category + 3-digit shop/donor hash + 5-digit pence + check digit.
 */
export function generateEAN13(
  category: string,
  priceGBP: number,
  donorId?: string
): string {
  const catNum = getCategoryNumericCode(category); // 2 digits
  const donorDigits = (donorId || "").replace(/\D/g, "");
  const mid = (donorDigits.slice(-3) || "000").padStart(3, "0"); // 3 digits
  const pence5 = Math.min(99999, Math.max(0, Math.round(priceGBP * 100)))
    .toString()
    .padStart(5, "0"); // 5 digits

  const base12 = `20${catNum}${mid}${pence5}`; // 12 digits
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(base12[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${base12}${checkDigit}`;
}

/**
 * Generates the scannable barcode string based on the shop's configured format.
 */
export function buildBarcodeValue(params: {
  settings: ShopSettings;
  category: string;
  priceGBP: number;
  donorId?: string;
}): { value: string; symbology: BarcodeSymbology } {
  const { settings, category, priceGBP, donorId } = params;

  if (settings.barcodeSymbology === "EAN13") {
    return {
      value: generateEAN13(category, priceGBP, donorId),
      symbology: "EAN13",
    };
  }

  const prefix =
    settings.barcodePrefix.replace(/[^A-Za-z0-9]/g, "").toUpperCase() || "SR";
  const cat = getCategoryAlphaCode(category);
  const pence = priceToPencePadded(priceGBP, 4);
  const donor = (donorId || "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 8);

  let template = settings.code128Format || "{PREFIX}-{CAT}-{PENCE}";
  let encoded = template
    .replaceAll("{PREFIX}", prefix)
    .replaceAll("{CAT}", cat)
    .replaceAll("{PENCE}", pence)
    .replaceAll("{DONOR}", donor);

  // Clean up trailing/duplicate separators if {DONOR} was empty
  encoded = encoded.replace(/--+/g, "-").replace(/^-|-$/g, "");

  return {
    value: encoded || `${prefix}-${cat}-${pence}`,
    symbology: "CODE128",
  };
}

export function formatGBP(value: number): string {
  return `£${value.toFixed(2)}`;
}

/**
 * Rounds an arbitrary GBP amount to clean UK charity shop price points
 * (nearest £0.50 below £10, nearest £1.00 from £10–£30, nearest £2.00 above £30).
 */
export function roundToCharityPricePoint(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1.0;
  if (raw < 1) return Math.max(0.5, Math.round(raw * 2) / 2);
  if (raw < 10) return Math.round(raw * 2) / 2;
  if (raw < 30) return Math.round(raw);
  return Math.round(raw / 2) * 2;
}
